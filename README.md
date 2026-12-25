# AAVRÉ — Contemporary Indian Wardrobe

A flagship, full-stack contemporary Indian fashion e-commerce platform uniting artisanal handloom aesthetics with modern architectural tailoring.

## Technology Stack

- **Frontend:** React 18, Vite, Tailwind CSS, React Router v6, Framer Motion, Lucide React, Axios
- **Backend:** Node.js, Express.js, `@libsql/client` (SQLite locally / Turso in production), JWT (HTTP-only cookie + Bearer token), bcryptjs, Helmet, `express-rate-limit`, `express-validator`
- **Testing:** Node.js built-in test runner, Supertest, isolated temporary SQLite database
- **Media:** 8 bespoke generated campaign & lookbook photographs in `client/public/images/` + curated HTTP-200 verified product photography + optional Cloudinary upload integration (uploaded binaries are never stored in SQLite)

## Design System

- Primary Obsidian: `#211C1B`
- Warm Ivory: `#F3EFE8`
- Deep Burgundy / Wine: `#773B43`
- Muted Sand / Gold: `#A88B68`
- Stone Grey: `#77766C`
- Pure White: `#FFFFFF`
- Soft Border: `#DED7CC`
- Typography: `Cormorant Garamond` (editorial headings) + `Inter` (body & uppercase micro-labels)

## Project Structure

```text
AAVRÉ/
├── client/                 # React + Vite storefront & protected admin dashboard
├── server/                 # Express + @libsql/client REST API, schema, seeds, tests
│   └── data/               # Local SQLite database file (gitignored)
├── render.yaml             # Render backend deployment blueprint
└── package.json            # Root convenience scripts
```

## Setup & Local Startup

### 1. Install Dependencies
```bash
npm run install:all
```

### 2. Configure Environment Variables
Copy `server/.env.example` to `server/.env`:
```bash
cp server/.env.example server/.env
```
By default in local development, the backend automatically creates and migrates a persistent SQLite database at `server/data/aavre.db` and seeds it on first boot if empty.

### 3. Seed or Resync Manually (Optional)
```bash
# Safe idempotent seed (never overwrites existing admin passwords)
npm run seed

# Reset catalogue tables only (categories, collections, products, settings)
npm --prefix server run seed -- --reset

# Explicitly ensure or sync the local development admin account
npm --prefix server run seed:admin
```

### 4. Demo Credentials (Local Development)
Configure your preferred demo credentials in `server/.env` before seeding:
- `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` (default local dev email: `admin@aavre.in`)
- `SEED_CUSTOMER_EMAIL` / `SEED_CUSTOMER_PASSWORD` (default local dev email: `ananya@example.com`)
- Dedicated Admin Login Portal: `http://localhost:5173/admin/login`

> **Security Note:** Never use default passwords in production. Set strong unique values for `JWT_SECRET`, `TURSO_AUTH_TOKEN`, and admin passwords.

### 5. Run the Application
In two terminals:
```bash
npm run dev:server
npm run dev:client
```
- Storefront: `http://localhost:5173`
- API Health: `http://localhost:5000/api/health`
- Admin Dashboard: `http://localhost:5173/admin/login`

## Build & Test Commands

```bash
# Production frontend build
npm run build

# Backend SQLite/Turso regression test suite (15 suites covering init, seed, auth, CRUD, checkout, persistence)
npm run test:server
```

## Production Deployment Architecture (Vercel + Render + Turso)

- **Database (Turso):**
  1. Create a Turso database (e.g. `turso db create aavre`).
  2. Obtain your `TURSO_DATABASE_URL` (`libsql://...`) and `TURSO_AUTH_TOKEN`.
  3. The server automatically runs idempotent `CREATE TABLE IF NOT EXISTS` migrations on startup. Production **strictly requires** a hosted `libsql://` or `https://` Turso URL (local SQLite files are rejected on ephemeral Render filesystems).
- **Backend (Render):** Use [render.yaml](render.yaml) or create a Web Service with Root Directory `server`.
  - Build command: `npm install`
  - Start command: `npm start`
  - Health check: `/api/health`
  - Required env vars:
    - `NODE_ENV=production`
    - `TURSO_DATABASE_URL=libsql://<your-db>.turso.io`
    - `TURSO_AUTH_TOKEN=<your-turso-token>`
    - `JWT_SECRET=<random string, min 32 chars>`
    - `CLIENT_URL=https://<your-vercel-domain>.vercel.app` (no trailing slash)
    - `COOKIE_SECURE=true`
    - `COOKIE_SAME_SITE=none`
    - `PAYMENT_MODE=demo`
- **Frontend (Vercel):** Set Root Directory to `client`. Uses [client/vercel.json](client/vercel.json).
  - Build command: `npm run build`
  - Output directory: `dist`
  - Required env var: `VITE_API_URL=https://<your-render-service>.onrender.com/api`

## Known Limitations & External Services

- **Payment Gateway:** Checkout runs in clearly labelled **Demo Checkout Mode** (`PAYMENT_MODE=demo`). Configure Razorpay or Stripe for live card/UPI processing.
- **Image Uploads:** Cloudinary upload endpoint (`/api/admin/upload`) requires `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET`. Uploaded image binaries are never stored in SQLite; direct image URLs work out of the box.
- **Transactional Email:** Order confirmation emails are not dispatched until an SMTP/Resend/SES provider is configured.
