import { BadRequestException, NotFoundException } from '@nestjs/common';
import { BorrowStatus } from '@prisma/client';
import { BorrowRequestsService } from './borrow-requests.service';
import { PrismaService } from '../prisma/prisma.service';

describe('BorrowRequestsService (unit)', () => {
  let service: BorrowRequestsService;
  let prisma: {
    book: { findMany: jest.Mock; update: jest.Mock };
    borrowRequest: { create: jest.Mock; findUnique: jest.Mock; update: jest.Mock };
    $transaction: jest.Mock;
  };

  beforeEach(() => {
    prisma = {
      book: {
        findMany: jest.fn(),
        update: jest.fn(),
      },
      borrowRequest: {
        create: jest.fn(),
        findUnique: jest.fn(),
        update: jest.fn(),
      },
      $transaction: jest.fn(),
    };
    service = new BorrowRequestsService(prisma as unknown as PrismaService);
  });

  it('throws BadRequestException when neither bookId nor bookIds is provided', async () => {
    await expect(service.create(1, {})).rejects.toThrow(BadRequestException);
  });

  it('throws NotFoundException if any bookId in reading list does not exist', async () => {
    prisma.book.findMany.mockResolvedValue([{ id: 1, title: 'Dune', availableCopies: 2 }]);

    await expect(
      service.create(1, { bookIds: [1, 999] }),
    ).rejects.toThrow(NotFoundException);
  });

  it('throws BadRequestException if a requested book has 0 available copies', async () => {
    prisma.book.findMany.mockResolvedValue([
      { id: 1, title: 'Dune', availableCopies: 0 },
    ]);

    await expect(service.create(1, { bookId: 1 })).rejects.toThrow(BadRequestException);
  });

  it('creates batch borrow requests from reading list bookIds', async () => {
    prisma.book.findMany.mockResolvedValue([
      { id: 1, title: 'Dune', availableCopies: 3 },
      { id: 2, title: 'The Hobbit', availableCopies: 2 },
    ]);
    prisma.$transaction.mockResolvedValue([
      { id: 11, bookId: 1, status: BorrowStatus.PENDING },
      { id: 12, bookId: 2, status: BorrowStatus.PENDING },
    ]);

    const res = await service.create(1, { bookIds: [1, 2], loanDays: 14 });
    expect(res).toEqual({
      requests: [
        { id: 11, bookId: 1, status: BorrowStatus.PENDING },
        { id: 12, bookId: 2, status: BorrowStatus.PENDING },
      ],
      count: 2,
    });
  });

  it('computes late fine and restores availableCopies when status updates to RETURNED', async () => {
    const dueDate = new Date('2026-12-10T00:00:00.000Z');
    prisma.borrowRequest.findUnique.mockResolvedValue({
      id: 7,
      bookId: 1,
      status: BorrowStatus.APPROVED,
      dueDate,
      returnedAt: null,
      fineAmount: 0,
      book: { id: 1, title: 'Dune', availableCopies: 2, totalCopies: 3 },
    });

    const tx = {
      book: { update: jest.fn().mockResolvedValue({}) },
      borrowRequest: {
        update: jest.fn().mockImplementation(({ data }) => Promise.resolve({ id: 7, ...data })),
      },
    };
    prisma.$transaction.mockImplementation((cb: (txClient: typeof tx) => Promise<unknown>) => cb(tx));

    const updated = await service.updateStatus(7, {
      status: BorrowStatus.RETURNED,
      returnedAt: '2026-12-13T15:00:00.000Z', // 3 days late
      ratePerDay: 2,
    });

    expect(tx.book.update).toHaveBeenCalledWith({
      where: { id: 1 },
      data: { availableCopies: { increment: 1 } },
    });
    expect(updated.fineAmount).toBe(6);
    expect(updated.status).toBe(BorrowStatus.RETURNED);
  });
});

