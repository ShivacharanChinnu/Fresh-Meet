# Taaza Maans

Taaza Maans ("fresh meat" in Hindi and Urdu) is a fresh-meat ordering platform for goat, sheep (mutton) and chicken,
built to grow into milk, eggs and more. Customers pick cuts, see delivery times for their pincode, choose a delivery
window and pay cash or UPI on delivery. Admins manage prices, products, stores, stock, coupons and orders from one console.

## Features

**Customers**
- Browse by animal, then by cut group (for example Goat → Head & Brain). Search, sort, pagination.
- Weighed cuts (grams) and counted items (pieces, packs, dozens). Quantities step up in the right increments.
- Pincode check on the home page and header. Only stores that serve the pincode are offered.
- Delivery time: express (ETA from prep and travel time, rounded to 5 minutes) or a 30-minute window for the
  next few days. Full windows are shown as booked.
- Cart that works without an account (saved on the device). Prices are recalculated on the server at every step.
- Coupons (percentage or flat, with caps, minimum orders, expiry and usage limits).
- Free-delivery progress bar, minimum-order rule, reorder, cancel (while the order is early), live order tracker.
- OTP sign-in by mobile number. No passwords. Saved addresses.

**Admin** (`/admin`)
- Dashboard: orders today, revenue, queue, low stock, top sellers, store open/pause switches.
- Orders: status filter, search, one-click status moves with notes, printable bill, full timeline.
- Prices: one screen for all prices, bulk "adjust by %", unsaved-change bar, history in the audit log.
- Products, categories (animal → group), stores (hours, prep/travel time, capacity, charges), delivery pincodes,
  per-store availability and stock, coupons, settings (announcement bar, master ordering switch, UPI ID), audit log.

**Platform**
- Server-side pricing, stock and capacity checks inside database transactions.
- Idempotent order placement (double submits never create two orders).
- Stock and coupon usage are restored when an order is cancelled.
- Security headers, role checks on every admin action, hashed OTPs and sessions, rate limits, magic-byte image checks.
- Cached catalogue with tag-based invalidation, indexed queries, paginated lists, skeleton loading states.

## Design for every customer

- **Mobile first.** Phones get a bottom tab bar (Home, Meat, Cart, Orders, Profile), a location pill under the app bar,
  and sticky action bars that sit above the tabs. Desktop gets a full header and a two-column checkout.
- **Photo-led.** Animals and cuts have photos. A cut without a photo shows a coloured tile with an icon, never a
  misleading picture.
- **Plain words.** Big buttons (48px and up), 16px inputs so phones do not zoom, one clear action per screen,
  numbered steps at checkout, and a call button wherever help might be needed.
- **Sign-in without passwords.** Six-box code entry with paste and one-time-code autofill.

## Photos and credits

Photos live in `public/images/`. Each one is shared under a Creative Commons licence, which requires attribution.
The credits page at `/credits` lists every photo, its photographer and licence. Keep `src/lib/photo-credits.ts`
in step with the files when you add or replace photos. Admins can upload product photos in `/admin`.

## Tech stack

Next.js 16 (App Router, Server Components and Server Actions) · React 19 · TypeScript · Tailwind CSS 4 ·
Prisma 6 with PostgreSQL · Zod 4 · lucide-react · Vitest.

## Getting started

Requirements: Node.js 20.9+ (tested on Node 24), npm, and a PostgreSQL database.

```bash
npm install
cp .env.example .env              # then set AUTH_SECRET, ADMIN_PHONE and DATABASE_URL
npx prisma dev -d -n taaza-maans  # optional: local PostgreSQL without Docker (see `npx prisma dev ls` for its URL)
npm run db:deploy                 # applies the migrations
npm run db:seed                   # sample catalogue, store, pincodes, coupons and the admin account
npm run dev                       # http://localhost:3000
```

Sign in:
- **Admin:** go to `/login`, enter the `ADMIN_PHONE` number, and read the 6-digit code from the dev server terminal.
- **Customer:** any other mobile number creates an account on first sign-in (the code also prints in the terminal).

Useful scripts:

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` / `npm start` | Production build and server |
| `npm test` | Unit tests for delivery-time, pricing, status, units and validation logic |
| `npm run typecheck` / `npm run lint` | Type check and ESLint |
| `npm run db:migrate` | Create and apply a migration after a schema change |
| `npm run db:seed` | Re-run the idempotent seed |
| `npm run db:studio` | Browse the database |
| `GET /api/health` | Liveness and database check for uptime monitors |

## Configuration

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | PostgreSQL connection string (local in development, hosted in production). |
| `AUTH_SECRET` | 32+ character secret that signs OTP hashes. **Required in production.** |
| `ADMIN_PHONE` | Mobile number seeded as the admin account. |
| `NEXT_PUBLIC_SITE_URL` | Public URL, used for metadata and the sitemap and robots files. |

Brand name, tagline, support contacts and the business timezone are in `src/lib/config.ts`.
The seeded store, pincodes, prices and stock are sample values: change them in `/admin` before going live.

## Before going live

1. **SMS or WhatsApp OTP.** In production, `src/lib/auth/sms.ts` fails closed until you connect a DLT-registered
   provider (for Indian mobile numbers, SMS needs DLT registration). Development prints codes to the terminal.
2. **Rate limiting** is in memory, so it applies per instance. Use Redis or your edge provider's limiter across
   several instances.
3. **Uploads** are written to `public/uploads`. Vercel's filesystem is read-only, so uploads are disabled on the live
   site and admins paste an `https://` photo link instead. To enable uploads in production, move them to object
   storage (Vercel Blob, S3 or R2) in `src/actions/admin/uploads.ts`.
4. **Payments.** Cash on delivery and UPI on delivery (you collect via your UPI ID) are built in. For online payment,
   add a gateway such as Razorpay. Verify the payment signature on the server before marking an order paid.
5. Set `AUTH_SECRET`, `NEXT_PUBLIC_SITE_URL`, and run behind HTTPS (HSTS is enabled in production).

## Deploying to Vercel

1. Import the GitHub repository in Vercel, or run `vercel link` in this folder.
2. Add a PostgreSQL database from the Vercel Marketplace (Prisma Postgres). This sets `DATABASE_URL`.
3. Add the production variables `AUTH_SECRET`, `ADMIN_PHONE` and `NEXT_PUBLIC_SITE_URL`.
4. Deploy. The `vercel-build` script runs `prisma generate`, `prisma migrate deploy` and `next build`.
5. Seed the production database once, using its `DATABASE_URL`: `npm run db:seed`.

## Project layout

```
prisma/                 schema, migrations, seed
src/app/                routes: storefront, account, checkout, orders, admin (layouts guard access)
src/actions/            server actions (every mutation checks the session and role)
src/lib/                domain logic and infrastructure
  checkout.ts           cart evaluation, delivery options, order placement transaction
  delivery-slots.ts     ETA and delivery-window maths (pure, tested)
  pricing.ts            totals, free delivery, coupon rules (pure, tested)
  order-status.ts       order state machine (pure, tested)
  orders.ts             status changes, cancellation with stock and coupon restore
  catalog.ts            cached catalogue and per-pincode availability
  units.ts, money.ts, time.ts   quantities, paise formatting, Indian Standard Time helpers
  validation.ts         Zod schemas for every input
  auth/                 OTP, sessions, rate limiting, SMS delivery
src/components/         UI, grouped by area (shop, cart, checkout, orders, account, admin)
src/hooks/              client hooks: cart store (localStorage), server action runner
```

## Design notes

- **Money and quantities.** Prices are integer paise. Weighed cuts store grams, so 250 g at ₹900/kg is exactly ₹225.
- **Trust boundary.** The browser sends product IDs and quantities only. Prices, stock, delivery fees, discounts
  and slot capacity are recalculated on the server, both at quote time and inside the order transaction.
- **Concurrency.** Stock decrements and coupon increments use conditional updates. Order status changes use a
  guarded update so two admins cannot move the same order twice. Slot capacity is checked in the same transaction.
- **Idempotency.** Each checkout session has a key. Repeated submissions return the original order.
- **Caching.** The catalogue is cached and invalidated by tag when an admin edits it. Availability is cached for
  60 seconds and invalidated on every order or stock change.
- **Time.** Business hours and windows use IST explicitly, so server location does not matter.

## Roadmap ideas

- Customer and rider notifications by WhatsApp or SMS at each status change.
- Live rider tracking and delivery-proof photos.
- Weekly subscriptions (for example 1 kg chicken every Sunday) with automatic orders.
- Festival pre-orders (Eid, Bakrid) with a separate capacity calendar and deposit.
- Referral rewards and loyalty points.
- Cut-style options per product (cleaned, halved, skinned) that add to the bill.
- Reviews and ratings per product and store.
- Multi-store fulfilment, so one cart can be split across the nearest stores.
- Milk and eggs: they are already seeded as "Coming soon" categories. Add groups and products in `/admin`, then
  untick "Coming soon". The units for milk (litres) and eggs (dozen, pack) already exist.
