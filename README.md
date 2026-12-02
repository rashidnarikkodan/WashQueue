# WashQueue

**Nobody wakes up excited to sit in a waiting area wondering how many cars are ahead of them.**

Getting your car washed shouldn't feel like a gamble with your afternoon. Every wash bay is a finite physical resource—and without real-time visibility, drivers waste time driving blind while stations juggle walk-ins, online bookings, and payouts by hand.

WashQueue connects **customers**, **station managers**, **business owners**, and **platform admins** around one live workflow: geospatial discovery, atomic slot holds, QR check-ins, pre/post-wash inspections, automated RazorpayX settlements, and an internal RAG assistant.

**Live:** [washqueue.rashidnarikkodan.online](https://washqueue.rashidnarikkodan.online)

---

## Why This Isn't Another CRUD App

Here is what is actually running under the hood:

- **Atomic bay capacity & walk-in carving:** Before a Razorpay order is even created, `reserveCapacityAtomically` runs a single MongoDB `findOneAndUpdate` with `$expr` guarding `advanceBookedCount < capacityTotal - walkInReservedSlots`. Concurrent checkouts can't overbook a bay, and walk-in bays stay protected.
- **Late-payment & expiry protection:** Slot holds (`BookingReservation`) have an expiration window. A `node-cron` cleanup job releases abandoned holds, and if a Razorpay webhook arrives *after* a hold expires, the reservation transitions to `EXPIRED_REFUND_NEEDED` instead of silently double-booking the bay or losing the payment.
- **Idempotent payouts & webhooks:** Settlements generate deterministic `idempotencyKey` references (`stl-<settlementId>-<attempt>`) for RazorpayX payouts. Incoming webhooks are deduplicated via a unique `{ provider, eventId }` index on `WebhookEventModel`, verified by signature, and broadcast over Socket.IO.
- **One-shot Redis hydration + Mapbox Matrix routing:** Station discovery runs a MongoDB `2dsphere` `$geoNear` pipeline, hydrates live queue depth and wait times for all matched stations in a single `redis.mget("station:live:*")` call, and batches driving distance + duration through the Mapbox Directions Matrix API (`IRouteDistanceProvider` → `MapboxMatrixService`).
- **Scoped real-time rooms:** Socket.IO rooms (`join_user`, `join_station`, `join_booking`) push `QUEUE_UPDATED`, `QUEUE_POSITION_CHANGED`, `BOOKING_CHECKED_IN`, `PAYMENT_UPDATED`, and `SETTLEMENT_UPDATED` straight to the active UI without polling.
- **RAG operational assistant:** Knowledge documents are split (`@langchain/textsplitters`), embedded, and indexed in Qdrant for semantic retrieval paired with Ollama or Gemini.

---

## Frontend Engineering Decisions

- **In-flight request deduplication + TTL cache:** `cachedRequest` coalesces identical concurrent API calls into a single network promise and caches responses per key with prefix invalidation on mutations.
- **Zero-waste landing path:** Role portals (`admin`, `owner`, `manager`), `recharts`, `maplibre-gl`, `jsqr` scanner, and the Razorpay Checkout SDK (`loadRazorpayScript`) are all loaded strictly on demand. Decorative `motion/react` animations are skipped on mobile viewports, and offscreen landing sections use `content-visibility: auto`.
- **Resilient geolocation:** Browser geolocation cascades from high-accuracy GPS → coarse location → IP fallback (`ipwho.is`), so desktop browsers without GPS hardware still resolve nearby stations.
- **PWA + CloudFront caching:** `vite-plugin-pwa` defers service-worker registration (`script-defer`), excludes heavy lazy chunks from the initial precache, and pairs with S3/CloudFront deployment rules (`immutable` 1-year cache on hashed assets, `no-cache` on `index.html` and `sw.js`).

---

## System Architecture

```mermaid
flowchart LR
  Client["React 19 PWA (S3 + CloudFront)"] -->|REST API| API["Express 5 Modular Monolith"]
  Client <-->|Rooms: user / station / booking| WS["Socket.IO"]
  WS --- API
  API --> Mongo["MongoDB (2dsphere + Transactions)"]
  API --> Valkey["Redis / Valkey (mget live state)"]
  API --> Qdrant["Qdrant (RAG Vectors)"]
  API -->|Cron Jobs| Workers["Reservation / No-Show / Settlement Jobs"]
  API -->|Checkout, Payouts, Routing, Media| Ext["Razorpay / RazorpayX / Mapbox / S3 / Cloudinary"]
```

Backend modules (`booking`, `payment`, `settlement`, `station`, `queue`, `wallet`, `artificial-intelligence`, `auth`, and more) follow Clean Architecture (`domain` → `application` → `infrastructure` → `presentation`) wired at the composition root.

---

## Tech Stack

| Layer | Stack |
| --- | --- |
| **Frontend** | React 19, TypeScript, Vite (Rolldown), Tailwind CSS v4, Zustand, React Router 7, MapLibre GL, Recharts, Socket.IO Client, `vite-plugin-pwa`, `jsqr` / `qrcode.react` |
| **Backend** | Node.js 24, Express 5, TypeScript, Socket.IO, Mongoose, `ioredis`, Razorpay, PDFKit, Nodemailer, `node-cron`, Pino, Zod, Argon2 |
| **AI & Search** | Qdrant (`@qdrant/js-client-rest`), LangChain Text Splitters, Ollama / Gemini |
| **Infra & QA** | `pnpm` workspaces, Docker & Docker Compose, AWS S3 / CloudFront, Cloudinary, Vitest, ESLint, Prettier, Husky |

---

## Run Locally

**Prerequisites:** Node.js `24.20.0` (`.nvmrc`), `pnpm` `11.25.0`, MongoDB, and Redis/Valkey.

```bash
# 1. Install workspace dependencies
pnpm install

# 2. Copy environment templates and fill in your credentials
cp client/.env.example client/.env
cp server/.env.example server/.env

# 3. Start both client and server in parallel
pnpm dev
```

<details>
<summary>Other workspace scripts (build, tests, checks)</summary>

- `pnpm build` — Build both client and server
- `pnpm test` — Run server unit tests (Vitest)
- `pnpm typecheck` — Type-check all workspaces
- `pnpm lint` — Lint all workspaces

</details>
