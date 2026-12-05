import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Body,
  Query,
  Req,
  ParseIntPipe,
  UseGuards,
} from '@nestjs/common';
import { BooksService } from './books.service';
import { CreateBookDto } from './dto/create-book.dto';
import { UpdateBookDto } from './dto/update-book.dto';
import { CreateReviewDto } from './dto/create-review.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { Role } from '@prisma/client';

@Controller('books')
export class BooksController {
  constructor(private readonly booksService: BooksService) {}

  /**
   * GET /books reads genreId, search, page, and limit from @Query()
   */
  @Get()
  findAll(
    @Query('genreId') genreId?: string,
    @Query('search') search?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.booksService.findAll({
      genreId: genreId ? parseInt(genreId, 10) : undefined,
      search,
      page: page ? parseInt(page, 10) : undefined,
      limit: limit ? parseInt(limit, 10) : undefined,
    });
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.booksService.findOne(id);
  }

  /**
   * Guarded book management endpoints (restricted to LIBRARIAN)
   */
  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.LIBRARIAN)
  create(@Body() dto: CreateBookDto) {
    return this.booksService.create(dto);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.LIBRARIAN)
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateBookDto) {
    return this.booksService.update(id, dto);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.LIBRARIAN)
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.booksService.remove(id);
  }

  @Post(':id/borrow')
  @UseGuards(JwtAuthGuard)
  borrow(@Param('id', ParseIntPipe) id: number) {
    return this.booksService.borrow(id);
  }

  @Post(':id/return')
  @UseGuards(JwtAuthGuard)
  returnBook(@Param('id', ParseIntPipe) id: number) {
    return this.booksService.returnBook(id);
  }

  @Post(':id/reviews')
  @UseGuards(JwtAuthGuard)
  upsertReview(
    @Param('id', ParseIntPipe) id: number,
    @Req() req: { user: { id: number; role: Role } },
    @Body() dto: CreateReviewDto,
  ) {
    return this.booksService.upsertReview(id, req.user.id, dto);
  }

  @Delete(':id/reviews/:reviewId')
  @UseGuards(JwtAuthGuard)
  removeReview(
    @Param('id', ParseIntPipe) id: number,
    @Param('reviewId', ParseIntPipe) reviewId: number,
    @Req() req: { user: { id: number; role: Role } },
  ) {
    return this.booksService.removeReview(id, reviewId, req.user);
  }
}

