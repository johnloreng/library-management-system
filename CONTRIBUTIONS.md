# Individual Contribution Log (Solo Developer)

**Project:** Library Management System (Capstone)  
**Repository:** `library-management-system`  
**Contributor:** `johnloreng` (`johnloreng@gmail.com`) — **Solo Developer**

> *Note:* This capstone submission was completed individually (solo) rather than in a multi-person team. All backend modules, database migrations, frontend pages, advanced feature integration, automated tests, and documentation were implemented and verified by the solo developer.

---

## Breakdown of Work Built Personally

### 1. Database Schema, Migrations & Seed Data (`api/prisma/`)
- Designed and migrated PostgreSQL schema with `Role`, `BorrowStatus`, and `BookingStatus` enums, and `User`, `Genre`, `Book`, `Review`, `BorrowRequest`, `Space`, and `Booking` models (`schema.prisma`, `migrations/`).
- Built idempotent seeding (`seed.ts`) populating 4 genres, 16 sample books, 5 study spaces, and bcrypt-hashed librarian (`librarian@library.com`, `librarian@library.org`) and patron (`patron@library.org`) accounts.

### 2. Authentication, RBAC & Security (`api/src/auth/`, `api/src/users/`)
- Implemented registration (`POST /auth/register`), login (`POST /auth/login`), refresh tokens (`POST /auth/refresh`), and profile endpoints (`GET /auth/me`, `GET /users/profile`).
- Implemented bcrypt password hashing, `JwtStrategy`, `JwtAuthGuard`, custom `@Roles()` decorator, and `RolesGuard`, plus login rate-limiting via `@nestjs/throttler`.

### 3. Catalog CRUD, Search & Pagination (`api/src/books/`, `api/src/genres/`)
- Implemented full validated CRUD for Genres and Books (`ValidationPipe`, `CreateBookDto`, `UpdateBookDto`, `CreateGenreDto`, `UpdateGenreDto`).
- Implemented case-insensitive title/author/ISBN search, `genreId` filtering, and `page`/`limit` skip-take pagination in `BooksService.findAll()`.

### 4. Borrow Tracking, Fine Calculator & Space Booking (`api/src/borrow-requests/`, `api/src/bookings/`)
- Built `POST /borrow-requests` supporting batch creation from a patron's reading list, `GET /borrow-requests/my`, and librarian-only `GET /borrow-requests` and `PATCH /borrow-requests/:id`.
- Implemented pure typed `calculateFine(dueDate, returnDate, ratePerDay)` utility and transactional stock updates (`availableCopies` decrement/restore) on approval and return.
- Built `GET /bookings/spaces` (`GET /spaces`), `POST /bookings` with Prisma `findFirst` overlap conflict checks (`ConflictException` on overlap), `GET /bookings/my`, `GET /bookings` (librarian-only), and `PATCH /bookings/:id`.

### 5. Advanced Feature: Book Reviews & Star Ratings (`api/src/books/`, `client/src/pages/BookDetail.jsx`)
- Added authenticated `POST /books/:id/reviews` (validated 1–5 star rating upsert) and `DELETE /books/:id/reviews/:reviewId` endpoints.
- Built an interactive star-rating picker, review submission/editing form, rating breakdown bars (5★ down to 1★), and average rating badges across `BookDetail.jsx` and `BookCard.jsx`.

### 6. Frontend Application & Librarian Admin UI (`client/src/`)
- Built the React + Vite + Tailwind UI: `HomePage.jsx`, `BookGrid.jsx` (with skeleton loading, error & empty states), `BookCard.jsx`, debounced `SearchBar.jsx`, and `BookDetail.jsx`.
- Built `ReadingListContext.jsx` (`ADD_BOOK`/`REMOVE_BOOK`/`CLEAR_LIST`, `localStorage` persistence, and guest-to-account reading list merge on login), `Navbar.jsx` live badge counter, `LoginPage.jsx`, `RegisterPage.jsx`, `ProtectedRoute.jsx`, `ReadingListPage.jsx`, `BorrowRequestPage.jsx`, and `SpaceBookingPage.jsx`.
- Built Librarian Admin pages (`client/src/pages/admin/AdminBooks.jsx`, `AdminBorrowRequests.jsx`, `AdminBookings.jsx`) for end-to-end catalog, borrow fine, and space booking administration.

### 7. Testing, CI/CD & Documentation
- Configured Jest unit and E2E test suites (`api/src/**/*.spec.ts` with mocked Prisma/Reflector and `api/test/*.e2e-spec.ts` with Supertest).
- Configured GitHub Actions PostgreSQL CI pipeline (`.github/workflows/deploy.yml`), production deployment configs (`render.yaml`, `client/vercel.json`), Postman collection (`docs/postman_collection.json`), `DEPLOYMENT.md`, and `README.md`.
