# Sellbye — Buy & Sell Worldwide

A modern classifieds marketplace inspired by eBay Kleinanzeigen, rebuilt for a **global audience** — with multi-language support (including full Arabic RTL), country-based feeds, live gold prices and real-time chat.

## Features

### Marketplace
- **Browse & search** listings by category, keyword and city
- **Country-based feed** — users see listings from their own country (e.g. Germany → German listings, USA → US listings)
- **Post ads** with images, categories and locations
- **Favorites** and **listing detail pages**
- **Location picker** with Middle East cities and global countries

### Accounts
- **Registration & login** (password hashing, API-based auth)
- **Profile editing**

### Languages & RTL
Full UI internationalization via a custom lightweight i18n layer (`src/lib/i18n`):

| Locale | Language | Direction |
| --- | --- | --- |
| `en` | English | LTR |
| `de` | Deutsch | LTR |
| `ar` | العربية | **RTL** (entire layout flips) |
| `es` | Español | LTR |
| `fr` | Français | LTR |
| `tr` | Türkçe | LTR |

Category names, search, auth screens and every UI string are translated. When Arabic is selected the whole layout switches to right-to-left.

### Live Gold Price
- Compact gold-price widget in the header (per gram)
- **21 Karat** and **24 Karat** rows
- Multi-currency display (USD, GBP, …) with live exchange rates
- Auto-refresh with a resilient fallback chain (goldprice.org → gold-api.com → Binance PAXG → DB snapshot → constant)

### Real-time Chat
- Socket.io based chat between buyers and sellers (`mini-services/chat-service`)

## Tech Stack

| Layer | Technology |
| --- | --- |
| Framework | Next.js 16 (App Router, API Route Handlers) |
| Language | TypeScript 5 (strict) |
| Styling | Tailwind CSS 4 |
| UI Components | shadcn/ui (New York) + Lucide Icons |
| Database | Prisma ORM + SQLite |
| Client State | Zustand |
| Server State | TanStack Query v5 |
| Validation | Zod + React Hook Form |
| Realtime | Socket.io (chat service) |
| Runtime | Bun |

## Getting Started

### Prerequisites
- [Bun](https://bun.sh) v1.x

### Setup

```bash
# 1. Install dependencies
bun install

# 2. Configure environment
cp .env.example .env

# 3. Create the database schema
bun run db:push

# 4. Seed demo listings
bun prisma/seed.ts

# 5. Start the app (http://localhost:3000)
bun run dev
```

### Chat Service (optional, for real-time chat)

```bash
cd mini-services/chat-service
bun install
bun run dev   # runs on port 3030
```

## Scripts

| Command | Description |
| --- | --- |
| `bun run dev` | Start dev server on port 3000 |
| `bun run build` | Production build (standalone output) |
| `bun run start` | Start production server |
| `bun run lint` | Run ESLint |
| `bun run db:push` | Push Prisma schema to SQLite |
| `bun run db:generate` | Generate Prisma Client |
| `bun prisma/seed.ts` | Seed demo data |

## Project Structure

```
├── src/
│   ├── app/
│   │   ├── api/            # Route handlers (auth, listings, categories, chats, favorites, gold-price, me)
│   │   └── page.tsx        # Single-page marketplace (client view switching)
│   ├── components/marketplace/   # Header, views, widgets (gold price, location picker, …)
│   ├── hooks/              # use-marketplace, use-gold-price, …
│   ├── lib/
│   │   ├── i18n/           # en / de / ar / es / fr / tr dictionaries + helpers
│   │   ├── cities.ts       # Middle East cities + global countries
│   │   ├── currency.ts     # supported currencies & symbols
│   │   └── auth.ts         # session & password helpers
│   └── store/              # Zustand store (currency, locale, …)
├── prisma/                 # schema.prisma, seed.ts, gold-seed.ts
├── db/                     # SQLite database file
└── mini-services/
    └── chat-service/       # Socket.io real-time chat (port 3030)
```

## License

Private project. All rights reserved.
