# AAVRÉ — Contemporary Indian Wardrobe

A flagship, full-stack contemporary Indian fashion e-commerce platform uniting artisanal handloom aesthetics with modern architectural tailoring.

## Technology Stack

- **Frontend:** React 18, Vite, Tailwind CSS, React Router v6, Framer Motion, Lucide React, Axios
- **Backend:** Node.js, Express.js, MongoDB, Mongoose, JWT (HTTP-only cookie + Bearer token), bcryptjs, Helmet, express-rate-limit, express-validator
- **Testing:** Node.js built-in test runner, Supertest, `mongodb-memory-server`
- **Media:** Original generated campaign photography in `client/public/images/` + curated Unsplash product photography + optional Cloudinary upload integration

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
├── server/                 # Express + Mongoose REST API, models, seeds, tests
└── package.json            # Root convenience scripts
```

## Setup & Local Startup

### 1. Install Dependencies
```bash
npm run install:all
```

### 2. Configure Environment Variables
Copy `server/.env.example` to `server/.env` and update values as needed:
```bash
cp server/.env.example server/.env
```
If you do not have a local MongoDB instance running, set `USE_MEMORY_DB=true` in `server/.env` for development (the server will automatically boot and seed an in-memory MongoDB database).

### 3. Seed the Database (when using a real MongoDB instance)
```bash
npm run seed
```
To reset categories, collections, products, and store settings:
```bash
npm --prefix server run seed -- --reset
```
To ensure or resync the local development administrator account without resetting products:
```bash
npm --prefix server run seed:admin
```

### 4. Demo Credentials (Local Development)
Configure your preferred demo credentials in `server/.env` before seeding:
- `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` (local dev email: `admin@aavre.in`)
- `SEED_CUSTOMER_EMAIL` / `SEED_CUSTOMER_PASSWORD` (local dev email: `ananya@example.com`)
- Dedicated Admin Login Portal: `http://localhost:5173/admin/login`

> **Security Note:** Never use default passwords in production. Set strong unique values for `JWT_SECRET`, `SEED_ADMIN_PASSWORD`, and `MONGODB_URI`.

### 5. Run the Application
In two terminals:
```bash
npm run dev:server
npm run dev:client
```
- Storefront: `http://localhost:5173`
- API Health: `http://localhost:5000/api/health`
- Admin Dashboard: `http://localhost:5173/admin`

## Build & Test Commands

```bash
# Production frontend build
npm run build

# Backend API integration test suite
npm run test:server
```

## REST API Overview

| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| GET | `/api/health` | Public | API health check & payment mode |
| POST | `/api/auth/register` | Public | Register customer account |
| POST | `/api/auth/login` | Public | Sign in (HTTP-only cookie + token) |
| POST | `/api/auth/logout` | Public | Clear session cookie |
| GET | `/api/auth/me` | Auth | Current user profile |
| GET | `/api/products` | Public | List products with filters, search, sort & pagination |
| GET | `/api/products/filters` | Public | Available categories, sizes, colours & price range |
| GET | `/api/products/:slug` | Public | Product details + related products |
| POST/PUT/DELETE | `/api/products` | Admin | Create, update, archive/delete product |
| GET | `/api/categories` | Public | List categories |
| GET | `/api/collections` | Public | List editorial collections |
| GET/POST/PUT/DELETE | `/api/cart` | Auth | Server-persisted shopping bag |
| GET/POST | `/api/wishlist` | Auth | Server-persisted wishlist |
| POST | `/api/orders` | Public/Auth | Create order (server-side price validation & stock decrement) |
| GET | `/api/orders/mine` | Auth | Customer order history |
| GET | `/api/admin/overview` | Admin | KPIs, revenue, low-stock & recent orders |
| GET/PATCH | `/api/admin/orders` | Admin | Manage orders & fulfilment status |
| GET/PATCH | `/api/admin/inventory` | Admin | Variant-level stock control |
| GET | `/api/admin/customers` | Admin | Customer directory & spend summary |
| POST | `/api/newsletter` | Public | Subscribe to newsletter |
| GET/PUT | `/api/settings` | Public / Admin | Store settings & homepage CMS |

## Production Deployment Architecture

- **Frontend (Vercel):** Set Root Directory to `client`. Uses [client/vercel.json](client/vercel.json) for SPA rewrites and security/cache headers.
  - Build command: `npm run build`
  - Output directory: `dist`
  - Required env var: `VITE_API_URL=https://<your-render-service>.onrender.com/api` (see `client/.env.example`)
- **Backend (Render):** Use the included [render.yaml](render.yaml) Blueprint or create a Web Service with Root Directory `server`.
  - Build command: `npm install`
  - Start command: `npm start`
  - Health check: `/api/health`
  - Required env vars:
    - `NODE_ENV=production`
    - `USE_MEMORY_DB=false`
    - `MONGODB_URI=<your MongoDB Atlas connection string with /aavre>`
    - `JWT_SECRET=<random string, min 32 chars>`
    - `CLIENT_URL=https://<your-vercel-domain>.vercel.app` (no trailing slash; comma-separate multiple origins)
    - `COOKIE_SECURE=true`
    - `COOKIE_SAME_SITE=none` (required for cross-origin Vercel ↔ Render cookies)
    - `PAYMENT_MODE=demo`
- **Database (MongoDB Atlas):** Ensure the Atlas cluster allows inbound connections from Render (in Atlas → **Network Access**, add `0.0.0.0/0` or Render's outbound IPs) and your database user has read/write permissions on `aavre`.

## Known Limitations & External Services

- **Payment Gateway:** Checkout runs in clearly labelled **Demo Checkout Mode** (`PAYMENT_MODE=demo`). Configure a real Razorpay or Stripe gateway for live card/UPI processing.
- **Image Uploads:** Cloudinary upload endpoint (`/api/admin/upload`) is implemented and requires `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET` in `server/.env`. Direct image URLs work out of the box.
- **Transactional Email:** Order confirmation emails are not dispatched until an SMTP/Resend/SES provider is configured.
