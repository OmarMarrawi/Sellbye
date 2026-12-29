# 01 — Project Analysis

## 1. Product overview

Sellbye is a global classifieds marketplace ("eBay Kleinanzeigen"-style): users browse and post
ads, save favorites, chat with sellers, and see live precious-metal prices plus a USD→SYP exchange
rate in the header. Current UI languages are **Arabic (RTL)** and **German (LTR)**; English exists
only as the fallback dictionary. Selectable display currencies are **SYP, USD, EUR**.

Key differentiators visible in the code:

- Gold/silver price ticker with multiple upstream providers and stale-data fallbacks.
- Syrian Pound exchange-rate ticker.
- AI price suggestion for a new ad and AI-generated replies for messages sent to seeded ("demo") sellers.
- Deep 3-level category taxonomy (156 nodes) localized in en/de/ar.
- Location picker covering 74 countries (396 cities) with only **Syria** and **Germany** enabled as
  active marketplaces for posting/location selection.

## 2. Repository layout

```
src/
  app/
    layout.tsx            root layout, fonts, Providers, Toaster, SW registration, PWA metadata
    manifest.ts           PWA manifest (standalone, theme #4f46e5)
    globals.css           Tailwind 4 + design tokens (light/dark) + animations + RTL selectors
    api/                  REST route handlers (Next.js App Router)
      route.ts            GET /api -> {message:"Hello, world!"}
      listings/           GET/POST /api/listings, GET/PATCH/DELETE /api/listings/[id],
                          POST /api/listings/[id]/view
      auth/               register, login, logout
      me/                 GET/POST/PATCH /api/me (session user + demo guest identity)
      categories/         GET /api/categories (tree)
      favorites/          GET/POST /api/favorites (toggle)
      conversations/      GET/POST /api/conversations,
                          GET /api/conversations/[id],
                          POST /api/conversations/[id]/messages
      ai/price/           POST /api/ai/price
      gold-price/         GET /api/gold-price
    page.tsx              renders <MarketplaceApp/>
  components/marketplace/
    marketplace-app.tsx   bootstrap, prefs, session, socket, view switch, layout shell
    header.tsx            navy header: back, brand, gold, SYP, location, language, theme, profile
    bottom-nav.tsx        mobile bottom bar with center Post button + unread badge
    footer.tsx            desktop footer with categories, benefits, CTA strip
    brand.tsx             BrandMark / BrandLogo
    listing-card.tsx      grid card (image, badges, price, favorite heart)
    category-tree-picker.tsx collapsible 3-level category picker
    gold-price-dropdown.tsx, syp-rate-dropdown.tsx  header tickers + popovers
    auth-dialog.tsx       login/register dialog
    profile-dialog.tsx    edit profile + change password
    chat-thread.tsx       message thread + composer + typing
    service-worker-registration.tsx
    views/                home-view, search-view, listing-detail, post-ad-view,
                          chats-view, my-ads-view, favorites-view
  hooks/
    use-marketplace.ts    all TanStack Query hooks + API calls
    use-i18n.ts           useT, useCategoryName, useCategoryOptions, useConditionLabel
  lib/
    db.ts                 Prisma client singleton
    auth.ts               scrypt password hashing, HMAC session token, cookie helpers
    dto.ts                mapListing, viewerFavoriteIds, parseImages
    chat-service.ts       conversation mapping, postMessage, demo-seller auto reply
    broadcast.ts          HTTP emit to Socket.IO service (port 3003)
    chat-socket.ts        singleton socket.io-client
    ai.ts                 CATEGORY_BASE_PRICE, CONDITION_MULTIPLIER, fallback replies, ZAI calls
    currency.ts           rates, symbols, convert/format/displayPrice
    format.ts             timeAgo, formatDateTime, initials, avatarColor, formatViews, labels
    image.ts              MAX_AD_IMAGES=6, fileToResizedDataUrl (canvas JPEG)
    cities.ts             REGIONS, COUNTRIES_DATA (74), ACTIVE_COUNTRIES, helpers
    place-names.ts        localized country/city names (en/de/ar/tr/fr/es)
    category-tree.ts      156-node tree, lookup maps, slugs, filtering helpers
    icons.ts              icon-name -> lucide component map
    i18n/                 index.ts + en.ts/de.ts/ar.ts (336 keys, namespaces)
    types.ts              all DTOs and query types
    api-client.ts         fetch wrapper throwing ApiError
    utils.ts              cn()
  store/app-store.ts      Zustand store (prefs, auth flags, route/history, filters)
  providers.tsx           QueryClientProvider + next-themes
mini-services/chat-service/index.ts   Socket.IO server (port 3003) + /health + /emit
prisma/
  schema.prisma           SQLite data model
  seed.ts                 12 categories (legacy flat), 33 demo sellers, 89 listings
  seed-categories.ts      idempotent upsert of the 156-node taxonomy
  gold-seed.ts            baseline gold/silver snapshot
  seed-images.json        remote image URL pool per product theme
public/                   icons (192/512/maskable/32), sw.js, offline.html, manifest assets
android-twa/              existing TWA wrapper (twa-manifest.json, gen-twa.js, README)
scripts/generate-icons.ts icon generator
seed-images.json          copy at root used during seeding
```

## 3. Technology stack (verified installed versions)

| Layer | Technology | Version |
|---|---|---|
| Framework | Next.js (App Router, `output: "standalone"`) | 16.4.6 |
| UI runtime | React | 19.3.1 |
| Language | TypeScript (strict build errors ignored via `typescript.ignoreBuildErrors: true`) | 5.x |
| Styling | Tailwind CSS 4 + custom tokens, shadcn/ui (Radix), `tw-animate-css` | 4.3.5 |
| Icons / motion | lucide-react 0.525.0, framer-motion 12.43.0 | |
| Client state | Zustand | 5.1.0 |
| Server cache | TanStack Query | 5.108.4 |
| Validation | Zod | 4.6.7 |
| ORM / DB | Prisma + SQLite (`db/custom.db`) | 6.19.3 |
| Realtime | socket.io + socket.io-client | 4.8.4 |
| Theming | next-themes (class, default light, system disabled) | |
| Toasts | sonner | |
| Dates | date-fns (locales de/ar) | |
| AI | z-ai-web-dev-sdk (server-side chat completions) | |
| Runtime / tooling | Bun, ESLint 9, TypeScript, `next-themes`, `bun run build` copies `.next/static` & `public` into standalone | |

`next.config.ts`: `output: "standalone"`, `reactStrictMode: false`,
`typescript.ignoreBuildErrors: true`, `allowedDevOrigins` contains `192.168.0.*`.

`package.json` scripts: `dev` (`next dev -p 3000 | tee dev.log`), `build` (next build + copy
steps — note the `cp -r` steps fail under Git Bash on Windows and must be done manually with
`cp -R`), `start` (`NODE_ENV=production bun .next/standalone/server.js`), `db:push`,
`db:generate`, `db:migrate`, `db:reset`.

Environment: `.env` has only `DATABASE_URL="file:../db/custom.db"` (relative to `prisma/`).
Standalone server needs an absolute `DATABASE_URL` when cwd is `.next/standalone`.

## 4. Frontend architecture

### 4.1 Bootstrap sequence (`marketplace-app.tsx`)
1. Read `localStorage["sellbye-prefs"]` → `{userId?, currency?, language?, location?, locationCountry?, locationTouched?}`.
2. Apply prefs to Zustand: migrate persisted `EUR` currency → `USD`; apply language, currency, location.
3. Language precedence: persisted pref → (after auth) user profile language → `detectBrowserLanguage()`
   (first navigator language among `ar`/`de` decides; default `de`).
4. Try `GET /api/me` (session cookie). If 200 → `setAuthUser` (`isLoggedIn=true`, email, profile language).
5. If 401 → `POST /api/me { id: prefs.userId }` to get-or-create a demo guest identity. Retries up to
   3 times with backoff `1500ms × attempt`; on final failure shows full-screen error with reload button.
6. Set `document.documentElement.lang` and `dir` (`rtl` for `ar`).
7. Connect Socket.IO singleton, emit `join user:{id}`, listen to `message` (invalidate
   `["messages", conversationId]` and `["conversations"]`) and `conversations-updated`
   (invalidate `["conversations"]`).
8. Render splash (BrandMark) until ready, then `Header` + animated view container + `Footer` + `BottomNav`.

### 4.2 Navigation model
No URL routes. Zustand holds `route: { view, listingId?, editListingId?, conversationId?, categorySlug? }`
and `history: Route[]` (max 20). `navigate(route)` pushes current route onto history and scrolls to
top; `back()` pops. Views: `home | search | detail | post | chats | favorites | myads`.
Search text lives in store (`searchQuery`), set by the home hero search form.

### 4.3 Server state (TanStack Query)
Query defaults: `staleTime 15s`, `retry 1`, `refetchOnWindowFocus false`.
Keys: `["me"]`, `["categories"]` (stale 60 s), `["gold-price"]` (stale 55 s, refetch 60 s,
refetch on window focus), `["listings", filters, viewerId]` (infinite), `["listing", id, viewerId]`
(enabled only when id AND viewerId truthy), `["favorites", viewerId]`,
`["conversations", viewerId]` (refetch every 20 s), `["messages", conversationId]`.
Mutations: bootstrap user, create/update/status/delete listing, count view, toggle favorite
(optimistic patch of listings + detail cache, then invalidates favorites/listings/listing),
start conversation, send message (invalidates messages + conversations), suggest price.

### 4.4 UI composition
- **Header** (sticky, navy): back button on non-home mobile; brand; gold pill + popover; SYP pill +
  popover; location picker popover (search, worldwide, region-grouped countries, active-country
  cities); language menu (ar/de) hidden on phones; theme toggle hidden on phones; profile menu
  (login/register or edit profile, my ads, favorites, chats, currency SYP/USD/EUR, mobile language
  + theme items, post ad, logout or "new demo identity").
- **BottomNav** (mobile < `md`, fixed): Home, Chats (total unread badge, cap "9+"), elevated amber
  "+" Post button, Favorites, My Ads.
- **Footer**: brand pitch, top-8 category links, benefits list, copyright, currencies, navy CTA strip.
- **Views**: Home (hero + search, stats, 16 category tiles, featured carousel, latest grid pageSize 20),
  Search (desktop sidebar / mobile sheet filters, debounced 120 ms query, sort, active chips, grid
  pageSize 24), Listing Detail (gallery + lightbox, price panel, chat/save/share, seller card, safety
  tips, similar ads, view counter), Post Ad (create/edit, 6 photos, category tree, condition,
  priceType, price+currency, AI suggest, delivery, country/city, validation), Chats (two-pane on
  desktop, list/thread on mobile, typing indicator), Favorites (grid), My Ads (status badge, sold/
  activate, edit, delete confirm).
- **Dialogs**: Auth (login/register tabs), Profile (name, email readonly, country/city, language,
  password change), lightbox, Radix AlertDialog for delete.

### 4.5 Design language
Light background `oklch(0.938 0.006 197)` (light gray), white cards, **navy primary**
`oklch(0.29 0.032 254)`, **amber/yellow highlight** `oklch(0.88 0.17 88)` for the Post button,
success green `oklch(0.53 0.09 168)`, radius 0.875 rem base, layered shadows, brand gradient,
aurora/dot-grid hero, scroll-reveal, card hover lift/parallax. Dark mode: navy dark
`oklch(0.185 0.014 252)`, primary `oklch(0.74 0.1 250)`. Fonts: Geist, Geist Mono, Noto Kufi
Arabic (`--font-arabic`). RTL rules keyed off `[dir=rtl]`. Toast host: sonner, top-center.

Note inconsistencies to reconcile in Android: PWA manifest uses `#4f46e5` / white; TWA manifest
uses petrol `#005F5F` / cream `#FDFBF7`; the UI itself uses navy/amber. The Android app should
follow the UI tokens (see file 04).

### 4.6 Internationalization
Custom layer in `src/lib/i18n/`: active `LANGUAGES = ["ar","de"]`; `en` dictionary is the fallback.
336 keys per language in namespaces (`postad` 44, `detail` 36, `profile` 29, `auth` 29, `search` 25,
`category` 23, `myads` 21, `chats` 18, `footer` 13, `gold` 11, `common` 11, `home` 10, `syp` 9,
`header` 8, `location` 7, `card` 7, `nav` 6, `lang` 6, `region` 5, `favorites` 5, `pricetype` 4,
`app` 4, `tree` 3, `currency` 2). `{placeholder}` interpolation. Category and place names come from
data objects (`names {en,de,ar}`, `place-names.ts`). `timeAgo` uses date-fns de/ar locales.

## 5. Backend architecture

- **Runtime:** Next.js Route Handlers (`export const dynamic = "force-dynamic"`), Node/Bun,
  synchronous Prisma queries. DB: SQLite file `db/custom.db`.
- **Auth:** stateless HMAC token. Password hash = `scryptSync(password, salt16, 64)` stored as
  `saltHex:hashHex`, verified with `timingSafeEqual`. Session token = `userId.expiry.signature`
  (signature = HMAC-SHA256 over `userId.expiry`, base64url), TTL 30 days, cookie
  `sellbye_session` (`httpOnly`, `sameSite=lax`, `path=/`, `secure:false`). Secret from
  `AUTH_SECRET` env or a hard-coded dev default. Only `/api/me` (GET/PATCH) actually reads the
  session; **all other endpoints trust `userId` / `viewerId` / `senderId` supplied by the client**.
- **Images:** no storage service. Client resizes to ≤1000 px JPEG q=0.75 data URL; stored as JSON
  string in `Listing.images`. Max 6 in UI, server accepts 8 × ≤4,000,000 chars.
- **Chat:** REST for history/send + Socket.IO mini-service (`mini-services/chat-service`, port
  3003) for fan-out. Next route handlers call `POST http://127.0.0.1:3003/emit` (1.5 s timeout,
  failures ignored). Client connects to `io("/?XTransformPort=3003")` through the hosting gateway.
  Rooms: `conv:{id}`, `user:{id}`. Events: `join`, `leave`, `typing`, `typing-stop`, `message`,
  `conversations-updated`. Demo sellers (seeded, `isDemoSeller=true`) auto-reply via ZAI LLM with a
  deterministic regex fallback.
- **Gold/FX:** `GET /api/gold-price` aggregates goldprice.org → gold-api.com + Binance PAXGUSDT →
  Yahoo GC=F/SI=F → DB snapshots → constants; FX from frankfurter.dev → open.er-api.com → static.
  60 s in-process cache, 10 min circuit-breaker cooldown, DB snapshots every ≥55 s, 8-day retention.
- **AI:** `POST /api/ai/price` LLM JSON or heuristic (category base price × condition multiplier).
- **Seed data:** 33 demo sellers across the world, 89 listings (100 total in live DB from earlier
  tests), 156 categories, remote seed image URLs on `z-cdn.chatglm.cn`.

## 6. Live data snapshot (dev DB at analysis time)

| Entity | Count |
|---|---|
| Users | 109 (33 demo sellers, 5 password users, rest guest bootstrap identities) |
| Listings | 100 (all active, 12 featured) |
| Categories | 156 (depth 1: 16, depth 2: 78, depth 3: 62) |
| Favorites | 3 |
| Conversations / Messages | 4 / 5 |
| Gold snapshots | 186 |

Top listing countries: Syria 20, Germany 10, USA 7, UK 5, UAE 4, Yemen 3.
Geo dataset: 74 countries, 396 global cities; active (selectable) countries: Syria (62 cities, SYP)
and Germany (108 cities, EUR) → 170 active cities.

## 7. Existing Android artifacts

- `android-twa/`: TWA wrapper manifest (`com.sellbye.app`, host `192.168.0.220:3000`, theme
  `#005F5F`, bg `#FDFBF7`, minSdk 24, target 36, keystore `android.keystore` alias `sellbye`,
  v1) + generator script + README. Notes: missing HTTPS `assetlinks.json`, keystore password is
  referenced in the README (rotate/remove before any release).
- Prebuilt `sellbye-v1.apk/.aab`, `sellbye-v2.apk/.aab` in repo root.
- `public/sw.js` only caches `offline.html` for failed navigations (`sellbye-offline-v1`).

## 8. Known gaps, bugs and technical debt (must be fixed or accounted for in Android)

| # | Finding | Impact on Android conversion |
|---|---|---|
| 1 | Authorization is client-supplied (`userId` in body/query, `viewerId`, `senderId`) | Native app must not replicate; backend needs token-derived identity (P12) |
| 2 | `PATCH /api/listings/[id]` does not force `price=0` for `free`/`swap` (POST does) | Normalize in client and/or backend |
| 3 | Category filter matches node + **direct** children slugs only; depth-3 grandchildren are missed when filtering a depth-1 node | Android search + backend should filter by `path` prefix (descendant-aware) |
| 4 | `GET /api/categories` count only counts direct active listings (not descendants) | Decide: show direct count (parity) or roll-up (better UX, document deviation) |
| 5 | Listing `category.name` returned by API is always the English name (`names.en`) | Client must localize via `names[lang]` or category dict; same on Android |
| 6 | Session cookie has `secure:false`; default `AUTH_SECRET` fallback | Use HTTPS + real secret; native client uses Bearer token |
| 7 | Images are base64 data URLs in DB/JSON (multi-MB payloads) | Must move to multipart upload + object storage + CDN URLs (or keep data URLs for MVP with strict limits) |
| 8 | Socket.IO client URL `/?XTransformPort=3003` is hosting-gateway specific | Introduce a dedicated WS URL/env config; otherwise ship REST polling only |
| 9 | `chat-service` README says port 3030, code uses 3003 | Use 3003 everywhere |
| 10 | Gold ticker refreshes every 60 s via client polling | Android: refresh while in foreground, WorkManager periodic (≥15 min) for cache warm-up |
| 11 | `next-intl` is installed but unused; `reactStrictMode:false`; TS build errors ignored | Do not carry over; Android uses typed resources |
| 12 | Listing PATCH accepts status `"deleted"` as well as DELETE | Keep soft-delete semantics |
| 13 | `/api/me` POST creates a **new** guest identity when no `id` is provided | Android must persist the guest id locally or register a real account |
| 14 | Category base price map keys don't match most of the 16 new top-level slugs | Mostly falls back to 100 base; improve mapping server-side |
| 15 | No push notifications; chat relies on 20 s polling + socket | Add FCM for background message alerts in Android phase |
| 16 | Seed images are third-party remote URLs (`z-cdn.chatglm.cn`) | May break/expire; host own copies for Android/Play |
