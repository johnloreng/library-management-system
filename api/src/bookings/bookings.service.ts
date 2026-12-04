import {
  Injectable,
  BadRequestException,
  NotFoundException,
  ConflictException,
  ForbiddenException,
} from '@nestjs/common';
import { BookingStatus, Role } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateBookingDto } from './dto/create-booking.dto';
import { UpdateBookingDto } from './dto/update-booking.dto';

function combineDateAndTime(dateStr: string | undefined, timeStr: string): Date {
  // Full ISO timestamp provided directly
  if (timeStr.includes('T') || /^\d{4}-\d{2}-\d{2}/.test(timeStr)) {
    return new Date(timeStr);
  }

  if (!dateStr) {
    throw new BadRequestException(
      'date (YYYY-MM-DD) is required when startTime/endTime are time-only strings (HH:mm).',
    );
  }

  const normalizedTime = /^\d{2}:\d{2}$/.test(timeStr) ? `${timeStr}:00` : timeStr;
  return new Date(`${dateStr}T${normalizedTime}Z`);
}

@Injectable()
export class BookingsService {
  constructor(private readonly prisma: PrismaService) {}

  async listSpaces() {
    return this.prisma.space.findMany({
      orderBy: { id: 'asc' },
    });
  }

  async create(userId: number, dto: CreateBookingDto) {
    const space = await this.prisma.space.findUnique({
      where: { id: dto.spaceId },
    });

    if (!space) {
      throw new NotFoundException(`Space #${dto.spaceId} not found`);
    }

    const startTime = combineDateAndTime(dto.date, dto.startTime);
    const endTime = combineDateAndTime(dto.date, dto.endTime);

    if (Number.isNaN(startTime.getTime()) || Number.isNaN(endTime.getTime())) {
      throw new BadRequestException('Invalid date, startTime, or endTime provided.');
    }

    if (endTime <= startTime) {
      throw new BadRequestException('endTime must be later than startTime.');
    }

    const bookingDate = dto.date
      ? new Date(`${dto.date}T00:00:00Z`)
      : new Date(
          Date.UTC(
            startTime.getUTCFullYear(),
            startTime.getUTCMonth(),
            startTime.getUTCDate(),
          ),
        );

    if (Number.isNaN(bookingDate.getTime())) {
      throw new BadRequestException('Invalid booking date.');
    }

    // Server-side overlap conflict check using Prisma findFirst
    const conflictingBooking = await this.prisma.booking.findFirst({
      where: {
        spaceId: dto.spaceId,
        status: { not: BookingStatus.CANCELLED },
        AND: [
          { startTime: { lt: endTime } },
          { endTime: { gt: startTime } },
        ],
      },
    });

    if (conflictingBooking) {
      throw new ConflictException(
        `${space.name} is already booked during that time window.`,
      );
    }

    return this.prisma.booking.create({
      data: {
        userId,
        spaceId: dto.spaceId,
        date: bookingDate,
        startTime,
        endTime,
        purpose: dto.purpose?.trim() || null,
        status: BookingStatus.CONFIRMED,
      },
      include: {
        space: true,
        user: { select: { id: true, email: true, role: true } },
      },
    });
  }

  async findMine(userId: number) {
    return this.prisma.booking.findMany({
      where: { userId },
      include: { space: true },
      orderBy: { startTime: 'desc' },
    });
  }

  async findAll(spaceId?: number, status?: BookingStatus) {
    return this.prisma.booking.findMany({
      where: {
        ...(spaceId ? { spaceId } : {}),
        ...(status ? { status } : {}),
      },
      include: {
        space: true,
        user: { select: { id: true, email: true, role: true } },
      },
      orderBy: { startTime: 'desc' },
    });
  }

  async updateStatus(
    id: number,
    user: { id: number; role: Role },
    dto: UpdateBookingDto,
  ) {
    const existing = await this.prisma.booking.findUnique({
      where: { id },
    });

    if (!existing) {
      throw new NotFoundException(`Booking #${id} not found`);
    }

    const isLibrarian = user.role === Role.LIBRARIAN;
    if (!isLibrarian) {
      if (existing.userId !== user.id) {
        throw new ForbiddenException('You can only update your own bookings');
      }
      if (dto.status !== BookingStatus.CANCELLED) {
        throw new ForbiddenException('Patrons can only cancel their own bookings');
      }
    }

    return this.prisma.booking.update({
      where: { id },
      data: { status: dto.status },
      include: {
        space: true,
        user: { select: { id: true, email: true, role: true } },
      },
    });
  }
}

