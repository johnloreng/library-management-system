import {
  Injectable,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { BorrowStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateBorrowRequestDto } from './dto/create-borrow-request.dto';
import { UpdateBorrowRequestDto } from './dto/update-borrow-request.dto';
import { calculateFine } from './fine-calculator';

const DEFAULT_LOAN_DAYS = 14;
const DEFAULT_FINE_RATE_PER_DAY = 1;

@Injectable()
export class BorrowRequestsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(userId: number, dto: CreateBorrowRequestDto) {
    const requestedIds = Array.from(
      new Set([
        ...(dto.bookId !== undefined ? [dto.bookId] : []),
        ...(dto.bookIds ?? []),
      ]),
    );

    if (requestedIds.length === 0) {
      throw new BadRequestException(
        'Provide either bookId or a non-empty bookIds array from your reading list.',
      );
    }

    const pickupDate = dto.pickupDate ? new Date(dto.pickupDate) : new Date();
    if (Number.isNaN(pickupDate.getTime())) {
      throw new BadRequestException('Invalid pickupDate format.');
    }

    const loanDays = dto.loanDays ?? DEFAULT_LOAN_DAYS;
    let dueDate: Date;
    if (dto.dueDate) {
      dueDate = new Date(dto.dueDate);
      if (Number.isNaN(dueDate.getTime())) {
        throw new BadRequestException('Invalid dueDate format.');
      }
    } else {
      dueDate = new Date(pickupDate.getTime() + loanDays * 24 * 60 * 60 * 1000);
    }

    const books = await this.prisma.book.findMany({
      where: { id: { in: requestedIds } },
    });

    if (books.length !== requestedIds.length) {
      const foundIds = new Set(books.map((b) => b.id));
      const missing = requestedIds.filter((id) => !foundIds.has(id));
      throw new NotFoundException(`Book(s) not found: ${missing.join(', ')}`);
    }

    const unavailable = books.filter((b) => b.availableCopies < 1);
    if (unavailable.length > 0) {
      throw new BadRequestException(
        `No copies currently available for: ${unavailable.map((b) => b.title).join(', ')}`,
      );
    }

    const createdRequests = await this.prisma.$transaction(
      requestedIds.map((bookId) =>
        this.prisma.borrowRequest.create({
          data: {
            userId,
            bookId,
            status: BorrowStatus.PENDING,
            pickupDate,
            dueDate,
            notes: dto.notes?.trim() || null,
          },
          include: {
            book: { include: { genre: true } },
            user: { select: { id: true, email: true, role: true } },
          },
        }),
      ),
    );

    // If caller sent a single bookId without bookIds, return the single object; otherwise return batch summary
    if (dto.bookId !== undefined && !dto.bookIds) {
      return createdRequests[0];
    }

    return {
      requests: createdRequests,
      count: createdRequests.length,
    };
  }

  async findMine(userId: number) {
    return this.prisma.borrowRequest.findMany({
      where: { userId },
      include: {
        book: { include: { genre: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findAll(status?: BorrowStatus) {
    return this.prisma.borrowRequest.findMany({
      where: status ? { status } : undefined,
      include: {
        book: { include: { genre: true } },
        user: { select: { id: true, email: true, role: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async updateStatus(id: number, dto: UpdateBorrowRequestDto) {
    const existing = await this.prisma.borrowRequest.findUnique({
      where: { id },
      include: { book: true },
    });

    if (!existing) {
      throw new NotFoundException(`BorrowRequest #${id} not found`);
    }

    const nextStatus = dto.status;
    const prevStatus = existing.status;

    const checkedOutStatuses = new Set<BorrowStatus>([
      BorrowStatus.APPROVED,
      BorrowStatus.BORROWED,
    ]);
    const wasCheckedOut = checkedOutStatuses.has(prevStatus);
    const willBeCheckedOut = checkedOutStatuses.has(nextStatus);

    let returnedAt = existing.returnedAt;
    let fineAmount = existing.fineAmount;

    if (nextStatus === BorrowStatus.RETURNED) {
      returnedAt = dto.returnedAt ? new Date(dto.returnedAt) : new Date();
      if (Number.isNaN(returnedAt.getTime())) {
        throw new BadRequestException('Invalid returnedAt date format.');
      }
      const rate = dto.ratePerDay ?? DEFAULT_FINE_RATE_PER_DAY;
      fineAmount = calculateFine(existing.dueDate, returnedAt, rate);
    }

    return this.prisma.$transaction(async (tx) => {
      if (!wasCheckedOut && willBeCheckedOut) {
        if (existing.book.availableCopies < 1) {
          throw new BadRequestException(
            `No available copies left for "${existing.book.title}"`,
          );
        }
        await tx.book.update({
          where: { id: existing.bookId },
          data: { availableCopies: { decrement: 1 } },
        });
      } else if (
        wasCheckedOut &&
        (nextStatus === BorrowStatus.RETURNED || nextStatus === BorrowStatus.REJECTED)
      ) {
        if (existing.book.availableCopies < existing.book.totalCopies) {
          await tx.book.update({
            where: { id: existing.bookId },
            data: { availableCopies: { increment: 1 } },
          });
        }
      }

      return tx.borrowRequest.update({
        where: { id },
        data: {
          status: nextStatus,
          returnedAt,
          fineAmount,
        },
        include: {
          book: { include: { genre: true } },
          user: { select: { id: true, email: true, role: true } },
        },
      });
    });
  }
}

