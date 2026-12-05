import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { BookingStatus, Role } from '@prisma/client';
import { BookingsService } from './bookings.service';
import { PrismaService } from '../prisma/prisma.service';

describe('BookingsService (unit)', () => {
  let service: BookingsService;
  let prisma: {
    space: { findUnique: jest.Mock; findMany: jest.Mock };
    booking: {
      findFirst: jest.Mock;
      create: jest.Mock;
      findMany: jest.Mock;
      findUnique: jest.Mock;
      update: jest.Mock;
    };
  };

  beforeEach(() => {
    prisma = {
      space: {
        findUnique: jest.fn(),
        findMany: jest.fn(),
      },
      booking: {
        findFirst: jest.fn(),
        create: jest.fn(),
        findMany: jest.fn(),
        findUnique: jest.fn(),
        update: jest.fn(),
      },
    };
    service = new BookingsService(prisma as unknown as PrismaService);
  });

  it('creates a booking when the space exists and there is no time conflict', async () => {
    prisma.space.findUnique.mockResolvedValue({ id: 1, name: 'Quiet Study Room A' });
    prisma.booking.findFirst.mockResolvedValue(null);
    prisma.booking.create.mockResolvedValue({
      id: 10,
      userId: 2,
      spaceId: 1,
      status: BookingStatus.CONFIRMED,
    });

    const result = await service.create(2, {
      spaceId: 1,
      date: '2026-12-20',
      startTime: '09:00',
      endTime: '11:00',
      purpose: 'Exam prep',
    });

    expect(prisma.booking.findFirst).toHaveBeenCalledTimes(1);
    expect(prisma.booking.create).toHaveBeenCalledTimes(1);
    expect(result.status).toBe(BookingStatus.CONFIRMED);
  });

  it('throws ConflictException when an overlapping active booking exists', async () => {
    prisma.space.findUnique.mockResolvedValue({ id: 1, name: 'Quiet Study Room A' });
    prisma.booking.findFirst.mockResolvedValue({ id: 99, spaceId: 1 });

    await expect(
      service.create(2, {
        spaceId: 1,
        date: '2026-12-20',
        startTime: '10:00',
        endTime: '12:00',
      }),
    ).rejects.toThrow(ConflictException);

    expect(prisma.booking.create).not.toHaveBeenCalled();
  });

  it('throws BadRequestException when endTime is not after startTime', async () => {
    prisma.space.findUnique.mockResolvedValue({ id: 1, name: 'Quiet Study Room A' });

    await expect(
      service.create(2, {
        spaceId: 1,
        date: '2026-12-20',
        startTime: '14:00',
        endTime: '13:00',
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('throws NotFoundException when space does not exist', async () => {
    prisma.space.findUnique.mockResolvedValue(null);

    await expect(
      service.create(2, {
        spaceId: 999,
        date: '2026-12-20',
        startTime: '09:00',
        endTime: '10:00',
      }),
    ).rejects.toThrow(NotFoundException);
  });

  it('prevents patrons from modifying bookings owned by other users', async () => {
    prisma.booking.findUnique.mockResolvedValue({ id: 5, userId: 99 });

    await expect(
      service.updateStatus(
        5,
        { id: 2, role: Role.PATRON },
        { status: BookingStatus.CANCELLED },
      ),
    ).rejects.toThrow(ForbiddenException);
  });
});

