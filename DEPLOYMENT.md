# Deployment Guide — Library Management System

This document details the production deployment setup, environment configuration, and issues resolved for both the **NestJS backend (`api/`)** and **React + Vite frontend (`client/`)**.

---

## 1. Architecture & Target Hosting

| Component | Directory | Stack | Recommended Hosting | Config File |
|---|---|---|---|---|
| **Backend API** | `api/` | NestJS 10, Prisma 6, TypeScript | **Render** (Web Service + Managed PostgreSQL) | [`render.yaml`](./render.yaml) |
| **Frontend Client** | `client/` | React 19, Vite 8, Tailwind CSS | **Vercel** (Static / SPA Hosting) | [`client/vercel.json`](./client/vercel.json) |
| **CI Verification** | `.github/workflows/` | GitHub Actions + PostgreSQL 16 | **GitHub Actions** | [`deploy.yml`](./.github/workflows/deploy.yml) |

> **Live Deployed URLs:**
> - **Frontend URL:** `<Add your Vercel deployment URL, e.g. https://library-management-client.vercel.app>`
> - **Backend API URL:** `<Add your Render service URL, e.g. https://library-management-api.onrender.com>`

---

## 2. Deploying the Backend (`api/`) on Render

A root [`render.yaml`](./render.yaml) Blueprint is included to provision both the PostgreSQL database (`library-db`) and the NestJS web service (`library-management-api`).

### Manual or Blueprint Steps
1. **Create a PostgreSQL Database** on Render (or Railway/Supabase) and copy its connection string (`DATABASE_URL`).
2. **Create a Web Service** pointing to this repository with:
   - **Root Directory:** `api`
   - **Build Command:**
     ```sh
     npm ci --include=dev && npx prisma generate && npm run build
     ```
   - **Start Command:**
     ```sh
     npx prisma migrate deploy && node dist/prisma/seed.js && npm run start
     ```
3. **Configure Environment Variables** in Render:
   - `DATABASE_URL` — PostgreSQL connection URL (`postgresql://user:pass@host:5432/library_db?schema=public`)
   - `JWT_SECRET` — Strong random secret for signing 15-minute access tokens
   - `JWT_REFRESH_SECRET` — Strong random secret for signing 7-day refresh tokens
   - `PORT` — `3000` (or Render's injected `PORT`)
   - `NODE_ENV` — `production`
4. Verify the health/portal endpoint by opening `<API_URL>/books` or `<API_URL>/` in your browser.

---

## 3. Deploying the Frontend (`client/`) on Vercel

1. Import the GitHub repository in **Vercel** and set:
   - **Root Directory:** `client`
   - **Framework Preset:** `Vite`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
2. Add the required Environment Variable in Vercel Project Settings:
   - `VITE_API_URL` = `<YOUR_DEPLOYED_RENDER_API_URL>` (no trailing slash, e.g. `https://library-management-api.onrender.com`)
3. **SPA Routing Fallback (`client/vercel.json`):**
   React Router handles client-side routes (`/books/:id`, `/login`, `/reading-list`, `/book-space`, `/admin/books`, etc.). [`client/vercel.json`](./client/vercel.json) rewrites all incoming paths to `/index.html` so direct page reloads do not return 404.
4. Update `client/.env` if testing against a staging/production backend locally, keeping `VITE_API_URL=http://localhost:3000` as the default local configuration.

---

## 4. Issues Resolved During Setup, CI & Deployment Prep

1. **TypeScript Output Path Mismatch (`dist/main.js` vs `dist/src/main.js`)**
   - *Symptom:* `api/tsconfig.json` compiles both `prisma/**/*.ts` and `src/**/*.ts` (and `test/**/*.ts`) into `outDir: "dist"`, causing TypeScript to emit `dist/src/main.js` rather than `dist/main.js`. Starting `node dist/main.js` in production would fail with `MODULE_NOT_FOUND`.
   - *Fix:* Updated `api/package.json` `"start"` and `"start:prod"` scripts to execute `node dist/src/main.js`.

2. **GitHub Actions Migration & Seed Failure (`P1001` Database Connection)**
   - *Symptom:* Initial CI builds failed during Prisma migration because no database server was running inside the GitHub Actions runner.
   - *Fix:* Configured a `postgres:16` service container with health checks in `.github/workflows/deploy.yml`, running `npx prisma migrate deploy`, `npm run db:seed`, `npm run test:unit`, `npm run test:e2e`, `npm run test`, and `npm run test:auth`.

3. **Frontend `.env` Excluded by Root `.gitignore`**
   - *Symptom:* Root `.gitignore` originally ignored `.env`, hiding `client/.env` (`VITE_API_URL`) from git tracking.
   - *Fix:* Scoped `.gitignore` strictly to `api/.env` (keeping backend secrets private) and explicitly unignored `!client/.env`.

4. **CORS & Pre-Flight Requests Between Vite & NestJS**
   - *Symptom:* Browser requests from `http://localhost:5173` (or deployed frontend origins) to the NestJS API require CORS headers.
   - *Fix:* Enabled `app.enableCors()` alongside `ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true })` in `api/src/main.ts`.

5. **Parallel E2E Test Isolation Against Shared PostgreSQL**
   - *Symptom:* Running multiple Jest E2E suites concurrently against the same database caused `afterAll` cleanup hooks to remove active test users mid-flight (`401 Unauthorized` in `JwtStrategy`).
   - *Fix:* Configured `maxWorkers: 1` in `api/test/jest-e2e.json` and scoped cleanup strictly to record IDs created within each suite.

6. **Booking Conflict Window & UTC Consistency**
   - *Symptom:* Comparing time-only strings (`09:00`–`11:00`) with date strings across timezones can create false overlaps or miss conflicts.
   - *Fix:* Normalized `date`, `startTime`, and `endTime` inputs into deterministic UTC `DateTime` intervals in `BookingsService`, checked via `prisma.booking.findFirst` (`startTime < requestedEnd && endTime > requestedStart`).
