import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateBookDto } from './dto/create-book.dto';
import { UpdateBookDto } from './dto/update-book.dto';
import { QueryBooksDto } from './dto/query-books.dto';
import { CreateReviewDto } from './dto/create-review.dto';
import { Prisma, Role } from '@prisma/client';

@Injectable()
export class BooksService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Builds a Prisma where clause from genreId/search and applies skip/take for pagination.
   */
  async findAll(query?: QueryBooksDto) {
    const where: Prisma.BookWhereInput = {};

    if (query?.genreId) {
      where.genreId = query.genreId;
    }

    if (query?.search && query.search.trim().length > 0) {
      const term = query.search.trim();
      where.OR = [
        { title: { contains: term, mode: 'insensitive' } },
        { author: { contains: term, mode: 'insensitive' } },
        { isbn: { contains: term, mode: 'insensitive' } },
      ];
    }

    const page = query?.page && query.page > 0 ? query.page : 1;
    const limit = query?.limit && query.limit > 0 ? query.limit : undefined;
    const skip = limit ? (page - 1) * limit : undefined;
    const take = limit;

    return this.prisma.book.findMany({
      where,
      skip,
      take,
      include: {
        genre: true,
        reviews: { select: { rating: true } },
        _count: { select: { reviews: true } },
      },
      orderBy: { title: 'asc' },
    });
  }

  async findOne(id: number) {
    const book = await this.prisma.book.findUnique({
      where: { id },
      include: {
        genre: true,
        reviews: {
          include: { user: { select: { id: true, email: true, role: true } } },
          orderBy: { createdAt: 'desc' },
        },
      },
    });
    if (!book) throw new NotFoundException(`Book #${id} not found`);
    return book;
  }

  async create(dto: CreateBookDto) {
    // Verify genre exists
    const genre = await this.prisma.genre.findUnique({ where: { id: dto.genreId } });
    if (!genre) {
      throw new NotFoundException(`Genre #${dto.genreId} does not exist`);
    }

    // Verify ISBN uniqueness
    const existing = await this.prisma.book.findUnique({ where: { isbn: dto.isbn } });
    if (existing) {
      throw new ConflictException(`Book with ISBN "${dto.isbn}" already exists`);
    }

    const { totalCopies = 1, ...rest } = dto;
    return this.prisma.book.create({
      data: { ...rest, totalCopies, availableCopies: totalCopies },
      include: { genre: true },
    });
  }

  async update(id: number, dto: UpdateBookDto) {
    await this.findOne(id);

    if (dto.genreId) {
      const genre = await this.prisma.genre.findUnique({ where: { id: dto.genreId } });
      if (!genre) {
        throw new NotFoundException(`Genre #${dto.genreId} does not exist`);
      }
    }

    return this.prisma.book.update({
      where: { id },
      data: dto,
      include: { genre: true },
    });
  }

  async remove(id: number) {
    await this.findOne(id);
    return this.prisma.book.delete({ where: { id } });
  }

  /** Decrement availableCopies by 1 (borrow) */
  async borrow(id: number) {
    const book = await this.findOne(id);
    if (book.availableCopies < 1) {
      throw new BadRequestException('No copies available');
    }
    return this.prisma.book.update({
      where: { id },
      data: { availableCopies: { decrement: 1 } },
      include: { genre: true },
    });
  }

  /** Increment availableCopies by 1 (return) */
  async returnBook(id: number) {
    const book = await this.findOne(id);
    if (book.availableCopies >= book.totalCopies) {
      throw new BadRequestException('All copies are already returned');
    }
    return this.prisma.book.update({
      where: { id },
      data: { availableCopies: { increment: 1 } },
      include: { genre: true },
    });
  }

  /** Create or update an authenticated patron's review & star rating for a book */
  async upsertReview(bookId: number, userId: number, dto: CreateReviewDto) {
    await this.findOne(bookId);

    return this.prisma.review.upsert({
      where: {
        bookId_userId: { bookId, userId },
      },
      update: {
        rating: dto.rating,
        comment: dto.comment?.trim() || null,
      },
      create: {
        bookId,
        userId,
        rating: dto.rating,
        comment: dto.comment?.trim() || null,
      },
      include: {
        user: { select: { id: true, email: true, role: true } },
      },
    });
  }

  /** Delete a review (allowed for review owner or LIBRARIAN) */
  async removeReview(
    bookId: number,
    reviewId: number,
    user: { id: number; role: Role },
  ) {
    const review = await this.prisma.review.findUnique({
      where: { id: reviewId },
    });

    if (!review || review.bookId !== bookId) {
      throw new NotFoundException(`Review #${reviewId} for book #${bookId} not found`);
    }

    if (review.userId !== user.id && user.role !== Role.LIBRARIAN) {
      throw new ForbiddenException('You can only delete your own review');
    }

    return this.prisma.review.delete({ where: { id: reviewId } });
  }
}
