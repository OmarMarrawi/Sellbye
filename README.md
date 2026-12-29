# Sellbye — Buy & Sell Worldwide

A modern classifieds marketplace inspired by eBay Kleinanzeigen, rebuilt for a **global audience** — with multi-language support (including full Arabic RTL), country-based feeds, live gold prices, real-time chat and a native Android app.

## Repository Contents

| Path | Description |
| --- | --- |
| `src/` | Next.js 16 web app (frontend + REST API route handlers) |
| `prisma/` | Prisma schema and seed scripts |
| `../android/` | Native Android client (separate project; Kotlin + Jetpack Compose; see [`README.md`](../android/README.md)) |
| `mini-services/chat-service` | Optional Socket.IO chat broadcast service |
| `docs/DEPLOYMENT.md` | Production deployment guide (Docker, environment, hardening) |
| `docs/android-native/` | Android rebuild documentation package |
| `android-twa/` | Legacy TWA wrapper (superseded by `../android/`) |

## Features

### Marketplace
- **Browse & search** listings by category (recursive tree filter), keyword, condition, price and location
- **Country-based feed** — users see listings from their own country by default
- **Post ads** with images (validated uploads for native, client-side resizing for web), categories and locations
- **Favorites**, **listing detail pages**, AI price suggestions
- **Location picker** with Middle East cities and global countries

### Accounts
- **Guest identities** for instant use, **registration & login** (scrypt password hashing, HMAC-signed session tokens)
- **Bearer-token sessions** for native clients, httpOnly cookie sessions for web
- **Profile editing** and password change

### Languages & RTL
Full UI internationalization via a custom lightweight i18n layer (`src/lib/i18n`) with LTR/RTL switching:

| Locale | Language | Direction |
| --- | --- | --- |
| `en` | English | LTR |
| `de` | Deutsch | LTR |
| `ar` | العربية | **RTL** |
| `es` | Español | LTR |
| `fr` | Français | LTR |
| `tr` | Türkçe | LTR |

### Live Gold Price
- Compact gold-price widget in the header (21K and 24K per gram), multi-currency with live FX and SYP rate
- Auto-refresh with a resilient fallback chain (goldprice.org → gold-api.com → Binance PAXG → DB snapshot → constant)

### Real-time Chat
- Buyer/seller conversations with demo-seller AI replies; native app polls, web can use the Socket.IO broadcast service

## Tech Stack

| Layer | Technology |
| --- | --- |
| Web framework | Next.js 16 (App Router, Route Handlers, standalone output) |
| Language | TypeScript 5 (strict typecheck enforced at build) |
| Styling | Tailwind CSS 4, shadcn/ui (New York), Lucide Icons |
| Database | Prisma ORM 6 + SQLite |
| Client state | Zustand, TanStack Query v5 |
| Validation | Zod + React Hook Form |
| Android | Kotlin 2, Jetpack Compose, Material 3, Hilt, Retrofit, Coil |
| Runtime | Bun 1.x; Docker image `oven/bun:1.3-slim` |

## Getting Started

### Prerequisites
- [Bun](https://bun.sh) v1.x

### Setup

```bash
bun install
cp .env.example .env        # set AUTH_SECRET for production
bunx prisma generate
bun run db:push             # create/update the local SQLite schema (db/custom.db is not committed)
bun prisma/seed-categories.ts   # required: seed the localized category tree
bun prisma/seed.ts          # optional: seed demo listings
bun run dev                 # http://localhost:3000
```

### Chat Service (optional)

```bash
cd mini-services/chat-service
bun install
bun run dev
```

## Scripts

| Command | Description |
| --- | --- |
| `bun run dev` | Start dev server on port 3000 |
| `bun run build` | Production build (standalone output + static asset copy) |
| `bun run start` | Start production server (cross-platform, `PORT`/`HOSTNAME` env) |
| `bun run typecheck` | TypeScript strict type check (`tsc --noEmit`) |
| `bun run test` | Unit tests (`tests/unit`, `bun test`) |
| `bun run smoke` | End-to-end API smoke test against `BASE_URL` (default `http://127.0.0.1:3000`) |
| `bun run lint` | Run ESLint |
| `bun run db:push` | Push Prisma schema to SQLite |
| `bun run db:generate` | Generate Prisma Client |

## Testing

```bash
bun run typecheck
bun run test
# with a server running (dev or production):
BASE_URL=http://127.0.0.1:3000 bun run smoke
```

Android tests live in the sibling project `../android/` (43 JVM unit/integration tests, 3 Compose UI tests):

```bash
cd ../android
./gradlew :app:testDebugUnitTest
./gradlew :app:connectedDebugAndroidTest   # requires an emulator/device
./gradlew :app:lintDebug
```

## Deployment

- **Web:** see [`docs/DEPLOYMENT.md`](./docs/DEPLOYMENT.md) — environment variables, `Dockerfile` + `docker-compose.yml`, HTTPS/reverse-proxy notes, health check `GET /api/health`, and API hardening details (Bearer tokens, uploads, rate limits, security headers).
- **Android:** see [`../android/README.md`](../android/README.md) — API base URL properties, release keystore signing via environment variables, `bundleRelease` for Play Store, and the submission checklist.

## Project Structure

```
├── src/
│   ├── app/
│   │   ├── api/            # Route handlers (auth, listings, uploads, categories, chats, favorites, gold-price, me, health)
│   │   └── page.tsx        # Single-page marketplace
│   ├── components/marketplace/
│   ├── hooks/
│   ├── lib/                # auth, rate-limit, uploads, category-tree, dto, i18n, cities, currency, ai, chat-service
│   └── store/
├── prisma/                 # schema.prisma + seed scripts
├── db/                     # SQLite database file
├── tests/unit/             # Bun unit tests
├── scripts/                # build/start/smoke/generate-icons scripts
├── mini-services/chat-service/
├── Dockerfile, docker-compose.yml
└── docs/                   # Android docs package + DEPLOYMENT.md
```

The native Android app lives in its own sibling directory: `../android/`.

## License

Private project. All rights reserved.
