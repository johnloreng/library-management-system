import 'reflect-metadata';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';

describe('Borrow Requests, Fine Calculation & Space Booking Conflicts (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let patronToken: string;
  let librarianToken: string;
  let sampleBookId: number;
  let sampleSpaceId: number;
  const createdBorrowIds: number[] = [];
  const createdBookingIds: number[] = [];
  const createdUserIds: number[] = [];

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    await app.init();

    prisma = app.get(PrismaService);

    const patronRes = await request(app.getHttpServer())
      .post('/auth/register')
      .send({ email: `e2e_tx_patron_${Date.now()}@library.test`, password: 'password123' })
      .expect(201);
    patronToken = patronRes.body.accessToken;
    createdUserIds.push(patronRes.body.user.id);

    const libRes = await request(app.getHttpServer())
      .post('/auth/register')
      .send({
        email: `e2e_tx_lib_${Date.now()}@library.test`,
        password: 'password123',
        role: 'LIBRARIAN',
      })
      .expect(201);
    librarianToken = libRes.body.accessToken;
    createdUserIds.push(libRes.body.user.id);

    const booksRes = await request(app.getHttpServer()).get('/books').expect(200);
    sampleBookId = booksRes.body[0].id;

    const spacesRes = await request(app.getHttpServer()).get('/bookings/spaces').expect(200);
    sampleSpaceId = spacesRes.body[0].id;
  });

  afterAll(async () => {
    if (createdBorrowIds.length > 0) {
      await prisma.borrowRequest.deleteMany({ where: { id: { in: createdBorrowIds } } });
    }
    if (createdBookingIds.length > 0) {
      await prisma.booking.deleteMany({ where: { id: { in: createdBookingIds } } });
    }
    if (createdUserIds.length > 0) {
      await prisma.user.deleteMany({
        where: { id: { in: createdUserIds } },
      });
    }
    await app.close();
  });

  it('handles reading-list borrow request, admin role checks, and late fine calculation', async () => {
    const dueDate = '2026-12-10T00:00:00.000Z';

    // Patron submits borrow request
    const createRes = await request(app.getHttpServer())
      .post('/borrow-requests')
      .set('Authorization', `Bearer ${patronToken}`)
      .send({ bookIds: [sampleBookId], dueDate, notes: 'E2E borrow request' })
      .expect(201);

    const requestId = createRes.body.requests[0].id;
    createdBorrowIds.push(requestId);

    // Patron cannot access admin listing or status update routes
    await request(app.getHttpServer())
      .get('/borrow-requests')
      .set('Authorization', `Bearer ${patronToken}`)
      .expect(403);

    await request(app.getHttpServer())
      .patch(`/borrow-requests/${requestId}`)
      .set('Authorization', `Bearer ${patronToken}`)
      .send({ status: 'APPROVED' })
      .expect(403);

    // Librarian lists all and approves
    const adminListRes = await request(app.getHttpServer())
      .get('/borrow-requests')
      .set('Authorization', `Bearer ${librarianToken}`)
      .expect(200);
    expect(adminListRes.body.some((r: { id: number }) => r.id === requestId)).toBe(true);

    const approveRes = await request(app.getHttpServer())
      .patch(`/borrow-requests/${requestId}`)
      .set('Authorization', `Bearer ${librarianToken}`)
      .send({ status: 'APPROVED' })
      .expect(200);
    expect(approveRes.body.status).toBe('APPROVED');

    // Librarian marks returned 4 days late at $2/day => fineAmount = 8
    const returnRes = await request(app.getHttpServer())
      .patch(`/borrow-requests/${requestId}`)
      .set('Authorization', `Bearer ${librarianToken}`)
      .send({
        status: 'RETURNED',
        returnedAt: '2026-12-14T15:00:00.000Z',
        ratePerDay: 2,
      })
      .expect(200);

    expect(returnRes.body.status).toBe('RETURNED');
    expect(returnRes.body.fineAmount).toBe(8);
  });

  it('rejects overlapping space bookings with 409 Conflict and guards admin /bookings', async () => {
    const testDate = '2027-05-20';

    const firstBooking = await request(app.getHttpServer())
      .post('/bookings')
      .set('Authorization', `Bearer ${patronToken}`)
      .send({
        spaceId: sampleSpaceId,
        date: testDate,
        startTime: '10:00',
        endTime: '12:00',
        purpose: 'Thesis writing',
      })
      .expect(201);
    createdBookingIds.push(firstBooking.body.id);

    // Overlapping time slot triggers 409 ConflictException
    await request(app.getHttpServer())
      .post('/bookings')
      .set('Authorization', `Bearer ${librarianToken}`)
      .send({
        spaceId: sampleSpaceId,
        date: testDate,
        startTime: '11:00',
        endTime: '13:00',
      })
      .expect(409);

    // Adjacent non-overlapping slot succeeds
    const adjacentBooking = await request(app.getHttpServer())
      .post('/bookings')
      .set('Authorization', `Bearer ${librarianToken}`)
      .send({
        spaceId: sampleSpaceId,
        date: testDate,
        startTime: '12:00',
        endTime: '14:00',
      })
      .expect(201);
    createdBookingIds.push(adjacentBooking.body.id);

    // Admin route GET /bookings blocked for patron, allowed for librarian
    await request(app.getHttpServer())
      .get('/bookings')
      .set('Authorization', `Bearer ${patronToken}`)
      .expect(403);

    const adminBookings = await request(app.getHttpServer())
      .get('/bookings')
      .set('Authorization', `Bearer ${librarianToken}`)
      .expect(200);
    expect(Array.isArray(adminBookings.body)).toBe(true);
  });
});

