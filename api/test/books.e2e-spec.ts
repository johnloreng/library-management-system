import 'reflect-metadata';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';

describe('Books, RolesGuard & Reviews (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let patronToken: string;
  let librarianToken: string;
  let genreId: number;
  let createdBookId: number | null = null;
  let createdReviewId: number | null = null;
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

    // Register a fresh patron for isolated E2E testing
    const patronEmail = `e2e_books_patron_${Date.now()}@library.test`;
    const regRes = await request(app.getHttpServer())
      .post('/auth/register')
      .send({ email: patronEmail, password: 'password123' })
      .expect(201);
    expect(regRes.body.user.role).toBe('PATRON');
    patronToken = regRes.body.accessToken;
    createdUserIds.push(regRes.body.user.id);

    // Use the seeded librarian account for protected librarian operations
    const libLoginRes = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: 'librarian@library.com', password: 'librarian123' })
      .expect(200);
    librarianToken = libLoginRes.body.accessToken;

    const genresRes = await request(app.getHttpServer()).get('/genres').expect(200);
    genreId = genresRes.body[0].id;
  });

  afterAll(async () => {
    if (createdReviewId) {
      await prisma.review.deleteMany({ where: { id: createdReviewId } });
    }
    if (createdBookId) {
      await prisma.book.deleteMany({ where: { id: createdBookId } });
    }
    if (createdUserIds.length > 0) {
      await prisma.user.deleteMany({
        where: { id: { in: createdUserIds } },
      });
    }
    await app.close();
  });

  it('prevents public registration from assigning the LIBRARIAN role', async () => {
    const email = `e2e_role_escalation_${Date.now()}@library.test`;

    const response = await request(app.getHttpServer())
      .post('/auth/register')
      .send({ email, password: 'password123', role: 'LIBRARIAN' })
      .expect(400);

    expect(response.body.message).toContain('property role should not exist');
    const user = await prisma.user.findUnique({ where: { email } });
    expect(user).toBeNull();
  });

  it('GET /books returns catalog books and supports search & pagination', async () => {
    const allRes = await request(app.getHttpServer()).get('/books').expect(200);
    expect(Array.isArray(allRes.body)).toBe(true);
    expect(allRes.body.length).toBeGreaterThan(0);

    const searchRes = await request(app.getHttpServer())
      .get('/books?search=Tolkien&page=1&limit=2')
      .expect(200);
    expect(searchRes.body.length).toBeGreaterThan(0);
    expect(searchRes.body.length).toBeLessThanOrEqual(2);
  });

  it('blocks unauthenticated and PATRON requests to POST /books', async () => {
    const payload = {
      title: 'Unauthorized Book',
      author: 'Test Author',
      isbn: `978000${Date.now().toString().slice(-7)}`,
      description: 'Should fail RBAC',
      totalCopies: 2,
      genreId,
    };

    await request(app.getHttpServer()).post('/books').send(payload).expect(401);

    await request(app.getHttpServer())
      .post('/books')
      .set('Authorization', `Bearer ${patronToken}`)
      .send(payload)
      .expect(403);
  });

  it('allows LIBRARIAN to create, update, review, and delete a book', async () => {
    const uniqueIsbn = `978999${Date.now().toString().slice(-7)}`;

    const createRes = await request(app.getHttpServer())
      .post('/books')
      .set('Authorization', `Bearer ${librarianToken}`)
      .send({
        title: 'E2E Test Book',
        author: 'Integration Tester',
        isbn: uniqueIsbn,
        description: 'Created during e2e test',
        totalCopies: 3,
        genreId,
      })
      .expect(201);

    createdBookId = createRes.body.id;
    expect(createRes.body.title).toBe('E2E Test Book');

    // Update book as librarian
    const patchRes = await request(app.getHttpServer())
      .patch(`/books/${createdBookId}`)
      .set('Authorization', `Bearer ${librarianToken}`)
      .send({ title: 'E2E Test Book Updated' })
      .expect(200);
    expect(patchRes.body.title).toBe('E2E Test Book Updated');

    // Advanced Feature: Star rating validation & review upsert
    await request(app.getHttpServer())
      .post(`/books/${createdBookId}/reviews`)
      .set('Authorization', `Bearer ${patronToken}`)
      .send({ rating: 6, comment: 'Out of bounds' })
      .expect(400);

    const reviewRes = await request(app.getHttpServer())
      .post(`/books/${createdBookId}/reviews`)
      .set('Authorization', `Bearer ${patronToken}`)
      .send({ rating: 5, comment: 'Fantastic read!' })
      .expect(201);
    createdReviewId = reviewRes.body.id;
    expect(reviewRes.body.rating).toBe(5);

    const detailRes = await request(app.getHttpServer())
      .get(`/books/${createdBookId}`)
      .expect(200);
    expect(detailRes.body.reviews.length).toBe(1);

    // Delete review as owner
    await request(app.getHttpServer())
      .delete(`/books/${createdBookId}/reviews/${createdReviewId}`)
      .set('Authorization', `Bearer ${patronToken}`)
      .expect(200);
    createdReviewId = null;

    // Delete book as librarian
    await request(app.getHttpServer())
      .delete(`/books/${createdBookId}`)
      .set('Authorization', `Bearer ${librarianToken}`)
      .expect(200);
    createdBookId = null;
  });
});
