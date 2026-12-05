# Library Management System

A full-stack **Library Management System** built with **NestJS**, **Prisma**, **PostgreSQL**, **React (Vite)**, and **Tailwind CSS**. Patrons can browse and search the book catalog, filter by genre, save books to a persistent reading list, submit borrow requests, book library study spaces (with server-side overlap prevention), and rate/review books. Librarians get protected admin tools for managing catalog books/genres, approving/returning borrow requests with automatic late-fine calculation, and overseeing study space reservations.

> **Solo Capstone Submission:** Built individually by `johnloreng` — see [`CONTRIBUTIONS.md`](./CONTRIBUTIONS.md) for the complete contribution breakdown.

---

## Live Deployed URLs

> Deployment instructions and production configuration (`render.yaml` & `client/vercel.json`) are documented in [`DEPLOYMENT.md`](./DEPLOYMENT.md).

- **Frontend (Vercel):** `<Add your deployed Vercel URL after connecting the repo>`
- **Backend API (Render):** `<Add your deployed Render URL after applying render.yaml>`
- **Local Development:** Frontend `http://localhost:5173` &bull; Backend API `http://localhost:3000`

---

## Features

### Core Features
- **Catalog Browsing, Search & Filtering:** Responsive card grid (`HomePage`, `BookGrid`, `BookCard`), debounced search (`350ms` across title, author, and ISBN), genre pill filtering, sorting (title/author ascending & descending), skeleton loading states, and detailed book pages (`/books/:id`).
- **Authentication & Role-Based Access Control (RBAC):** JWT authentication (`/auth/register`, `/auth/login`, `/auth/refresh`, `/auth/me`) with `bcrypt` password hashing, `JwtStrategy`, `RolesGuard` (`PATRON` vs `LIBRARIAN`), and login rate-limiting (`5 requests/min` via `@nestjs/throttler`).
- **Reading List Context & Persistence:** React Context + `useReducer` (`ADD_BOOK`, `REMOVE_BOOK`, `CLEAR_LIST`, `MERGE_LIST`) persisted in `localStorage`, live count badge in `Navbar`, and **guest-to-account list merging** upon login/registration.
- **Borrow Request Tracking & Fine Calculator:** Protected `/borrow` flow creating tracked `BorrowRequest` entries from the patron's reading list (`POST /borrow-requests`). Librarians approve, mark borrowed, reject, or record returns (`PATCH /borrow-requests/:id`), automatically updating copy inventory and calculating overdue fines via `calculateFine(dueDate, returnDate, ratePerDay)`.
- **Study Space Booking with Conflict Protection:** Protected `/book-space` reservation form (`space` dropdown, `date`, `startTime`, `endTime`, optional `purpose`) backed by `POST /bookings`, running a Prisma `findFirst` time-overlap check and rejecting conflicts with `409 ConflictException`.
- **Librarian Admin Console:** Protected React admin routes (`/admin/books`, `/admin/borrow-requests`, `/admin/bookings`) wired to librarian-guarded endpoints for catalog/genre CRUD, borrow workflow & fine settlement, and space reservation management.

### Advanced Feature: Book Reviews & Star Ratings
- **End-to-End Implementation:** Authenticated `POST /books/:id/reviews` (1–5 star rating upsert per user/book) and `DELETE /books/:id/reviews/:reviewId` endpoints, paired with an interactive star rating selector, review editor, visual 5★–1★ rating distribution bars on `BookDetail`, and average star badges on `BookCard`.

---

## Screenshots

### Catalog Browsing, Genre Filters & Search
![Catalog Page](./docs/screenshots/catalog.png)

### Book Details, Reading List Toggle & Star Ratings
![Book Detail and Reviews](./docs/screenshots/book-detail.png)

### Authentication (Login Flow)
![Login Page](./docs/screenshots/login.png)

---

## Tech Stack

| Layer | Technologies |
|---|---|
| **Backend (`api/`)** | NestJS 10, TypeScript 5, Prisma ORM 6, PostgreSQL 16, Passport JWT, `bcrypt`, `class-validator`, `@nestjs/throttler` |
| **Frontend (`client/`)** | React 19, Vite 8, React Router 7, Axios, Tailwind CSS 3, Lucide Icons |
| **Testing** | Jest 30, `ts-jest`, `@nestjs/testing`, Supertest |
| **CI/CD & Hosting** | GitHub Actions (`postgres:16` service container), Render Blueprint (`render.yaml`), Vercel (`client/vercel.json`) |

---

## Project Structure

```text
library-management-system/
├── api/                                  # NestJS backend
│   ├── prisma/
│   │   ├── schema.prisma                 # User, Genre, Book, Review, BorrowRequest, Space, Booking
│   │   ├── migrations/                   # Prisma SQL migrations
│   │   └── seed.ts                       # Genres, 16 books, 5 spaces, librarian & patron accounts
│   ├── src/
│   │   ├── auth/                         # AuthController, AuthService, JwtStrategy, RolesGuard + specs
│   │   ├── books/                        # Books CRUD, search/pagination, reviews + DTOs
│   │   ├── genres/                       # Genres CRUD + DTOs
│   │   ├── borrow-requests/              # Reading-list borrow tracking, fine-calculator + specs
│   │   ├── bookings/                     # Space listing, conflict-checked booking + specs
│   │   ├── users/                        # User management & profile endpoints
│   │   ├── prisma/                       # PrismaService & PrismaModule
│   │   ├── app.module.ts
│   │   └── main.ts
│   ├── test/                             # Supertest E2E suites (books.e2e-spec.ts, transactions.e2e-spec.ts)
│   └── package.json
├── client/                               # React + Vite frontend
│   ├── src/
│   │   ├── components/                   # Navbar, BookCard, BookGrid, SearchBar, ProtectedRoute
│   │   ├── context/                      # ReadingListContext (reducer + localStorage + guest merge)
│   │   ├── pages/                        # HomePage, BookDetail, LoginPage, RegisterPage, ReadingListPage, BorrowRequestPage, SpaceBookingPage
│   │   │   └── admin/                    # AdminBooks, AdminBorrowRequests, AdminBookings
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── .env                              # VITE_API_URL=http://localhost:3000
│   ├── vercel.json                       # SPA fallback rewrites
│   └── package.json
├── docs/
│   ├── postman_collection.json           # Postman requests for all API endpoints
│   └── screenshots/                      # UI screenshots
├── .github/workflows/deploy.yml          # CI build, migrate, seed, unit & E2E verification
├── render.yaml                           # Render Postgres + NestJS deployment blueprint
├── DEPLOYMENT.md                         # Deployment guide and resolved issues
├── CONTRIBUTIONS.md                      # Solo contribution log
└── README.md
```

---

## Local Setup Instructions

### Prerequisites
- **Node.js** >= 20
- **PostgreSQL** >= 14 running locally

### 1. Backend Setup (`api/`)
```sh
cd api
cp .env.example .env
# Edit api/.env and set DATABASE_URL, JWT_SECRET, and JWT_REFRESH_SECRET

npm install
npx prisma generate
npx prisma migrate deploy
npm run db:seed
npm run start:dev
```
The API will start on `http://localhost:3000`.

**Seeded Demo Accounts:**
- **Librarian:** `librarian@library.com` / `librarian123` (or `librarian@library.org` / `librarian123`)
- **Patron:** `patron@library.org` / `patron123`

### 2. Frontend Setup (`client/`)
```sh
cd client
npm install
# client/.env already defines VITE_API_URL=http://localhost:3000
npm run dev
```
The React app will start on `http://localhost:5173`.

---

## Running Tests

From the `api/` directory (with PostgreSQL running and migrated/seeded):

```sh
# TypeScript type-check
npx tsc --noEmit

# Unit tests (fine calculator, RolesGuard, mocked Prisma services)
npm run test:unit

# End-to-end HTTP tests (Supertest: books, RBAC, reviews, borrow fines, booking conflicts)
npm run test:e2e

# Integration & Auth/CRUD scripts
npm run test
npm run test:auth
```

From the `client/` directory:

```sh
npm run lint
npm run build
```

---

## Key API Endpoints

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `POST` | `/auth/register`, `/auth/login`, `/auth/refresh` | Public | Register, login (rate-limited), refresh JWT |
| `GET` | `/auth/me`, `/users/profile` | Authenticated | Current user profile |
| `GET` | `/books`, `/books/:id`, `/genres` | Public | Catalog listing, search/filter/pagination, genres |
| `POST/PATCH/DELETE` | `/books`, `/books/:id`, `/genres` | `LIBRARIAN` | Catalog & genre administration |
| `POST/DELETE` | `/books/:id/reviews`, `/books/:id/reviews/:reviewId` | Authenticated | Submit/update/delete 1–5 star book reviews |
| `POST` | `/borrow-requests` | Authenticated | Create borrow request(s) from reading list |
| `GET` | `/borrow-requests/my` | Authenticated | View own borrow requests & fines |
| `GET`, `PATCH` | `/borrow-requests`, `/borrow-requests/:id` | `LIBRARIAN` | List all requests; update status & auto-compute fines |
| `GET` | `/bookings/spaces`, `/spaces` | Public | List available study spaces |
| `POST` | `/bookings` | Authenticated | Reserve study space (throws `409 Conflict` on overlap) |
| `GET` | `/bookings/my`, `/bookings` | Auth / `LIBRARIAN` | Patron own bookings / Librarian all bookings |
| `PATCH` | `/bookings/:id` | Owner / `LIBRARIAN` | Cancel or update booking status |

A complete Postman collection is available at [`docs/postman_collection.json`](./docs/postman_collection.json).
