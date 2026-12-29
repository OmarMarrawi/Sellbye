# 02 — Data Model & Business Logic Specification

Everything the Android client (and any rebuilt backend) must reproduce. Values are taken from the
current code; "web behavior" = parity target unless marked as a fix.

## 1. Database schema (Prisma / SQLite)

All ids are `cuid()`. `createdAt` defaults `now()`, `updatedAt` `@updatedAt`.

### User (`users`)
| Field | Type | Default / Notes |
|---|---|---|
| id | String @id | cuid |
| name | String | display name |
| email | String? @unique | lowercase, registered users only |
| passwordHash | String? | `saltHex:hashHex` (scrypt, 64-byte key) |
| language | String | default `"en"` in schema; registration sets `"de"` (or request value); guests created as `"de"` |
| city | String | default `""` |
| country | String | default `""` |
| isDemoSeller | Boolean | default `false`; `true` only for seeded sellers (AI auto-replies) |
| createdAt / updatedAt | DateTime | |
| relations | listings[], favorites[], messages[], conversationsAsBuyer[], conversationsAsSeller[] | |

### Category (`categories`)
| Field | Type | Notes |
|---|---|---|
| id | String @id | |
| slug | String @unique | top-level `electronics`; deeper namespaced `fashion/women/shoes` (full path joined by `/`) |
| name | String | English name |
| icon | String | lucide icon key (e.g. `Smartphone`, `Shirt`) |
| path | String | default `""`; full path `a/b/c` (same as slug for all nodes) |
| depth | Int | 1, 2, or 3 |
| names | String | JSON `{"en":"..","de":"..","ar":".."}` |
| index | | `@@index([path])` |

### Listing (`listings`)
| Field | Type | Default / Notes |
|---|---|---|
| id | String @id | |
| title | String | 3–100 |
| description | String | 10–5000 |
| price | Float | 0–10,000,000; forced 0 for `free`/`swap` on create |
| currency | String | default `"EUR"`; enum EUR / USD / GBP / SYP |
| priceType | String | default `"fixed"`; fixed / negotiable / free / swap |
| condition | String | default `"good"`; new / like_new / good / used |
| categoryId | String → Category | |
| sellerId | String → User | |
| city | String | 1–80 |
| country | String | 1–80 |
| images | String | default `"[]"`; JSON array of image URLs or base64 data URLs |
| status | String | default `"active"`; active / sold / deleted |
| views | Int | default 0 |
| featured | Boolean | default false ("Top ad") |
| delivery | Boolean | default false (shipping offered) |
| createdAt / updatedAt | DateTime | |
| index | | `@@index([categoryId])`, `@@index([status, createdAt])` |

### Favorite (`favorites`)
`id`, `userId` → User, `listingId` → Listing, `createdAt`, `@@unique([userId, listingId])`.

### Conversation (`conversations`)
`id`, `listingId` → Listing, `buyerId` ("buyer") → User, `sellerId` ("seller") → User,
`buyerReadAt?`, `sellerReadAt?`, `lastMessageAt` (default now), `createdAt`, `messages[]`,
`@@unique([listingId, buyerId])`.

### Message (`messages`)
`id`, `conversationId` → Conversation, `senderId` → User, `content`, `createdAt`,
`@@index([conversationId, createdAt])`.

### GoldPriceSnapshot (`gold_price_snapshots`)
`id`, `metal` (`"XAU"` | `"XAG"`), `usdPerOunce` Float, `source` default `"gold-api.com"`,
`fetchedAt`, `@@index([metal, fetchedAt])`.

## 2. DTO shapes (wire JSON)

```
UserDTO          { id, name, email?, city, country, language, isDemoSeller, createdAt }
CategoryRefDTO   { id, slug, name, icon, path, depth }
CategoryDTO      { id, slug, name, names:{en,de,ar}, icon, path, depth, count, children: CategoryDTO[] }
SellerDTO        { id, name, city, country, isDemoSeller }            // embedded in ListingDTO
ListingDTO       { id, title, description, price, currency, priceType, condition,
                   city, country, images: string[], status, views, featured, delivery,
                   createdAt, updatedAt,
                   category: CategoryRefDTO,
                   seller: SellerDTO,
                   favoriteCount, isFavorite: boolean }
MessageDTO       { id, conversationId, senderId, senderName, content, createdAt }
ConversationListItemDTO {
                   id, viewerRole: "buyer"|"seller",
                   otherUser: { id, name, isDemoSeller },
                   listing: { id, title, price, currency, priceType, image?, city, country, status },
                   lastMessage: MessageDTO | null,
                   unreadCount, lastMessageAt }
ConversationDetailDTO {
                   conversation: { id, listing: ListingDTO (summary incl. seller + category), viewerRole, otherUser },
                   messages: MessageDTO[] }
ListingsPageDTO  { items: ListingDTO[], total, page, pageSize, hasMore }
PriceSuggestionDTO { min, max, suggested, currency, source: "ai"|"heuristic" }
GoldPriceDTO     { gold, silver: MetalQuoteDTO, rates:{EUR,GBP}, sypPerUsd, sypStale: boolean,
                   source, fxSource, fetchedAt, stale: boolean }
MetalQuoteDTO    { usdPerOunce, usdPerGram, changePct24h?, referenceClose?, referenceAt? }
```

`mapListing` derives: `category.name` = `category.names.en || category.name` (always English from
API), `images` parsed from JSON (malformed → `[]`), `favoriteCount` = `_count.favorites`,
`isFavorite` = id ∈ viewer's favorite listing ids, `seller` = `{id,name,city,country,isDemoSeller}`.

## 3. Business rules by domain

### 3.1 Auth & identity
- **Password hashing:** `salt = randomBytes(16)`, `key = scryptSync(password, salt, 64)`;
  stored `salt.hex + ":" + key.hex`; verify with `timingSafeEqual`.
- **Session token:** `userId + "." + expiryMs + "." + signature`, where
  `signature = base64url(HMAC-SHA256(secret, userId + "." + expiryMs))`, TTL 30 days.
  Cookie `sellbye_session`, `httpOnly`, `sameSite=lax`, `path=/`, `secure=false` (fix in prod).
- **Register:** `name` 2–60, `email` lowercased valid ≤120 and unique (409 `email_in_use`),
  `password` 8–72, `city`/`country` ≤80 optional, `language` ≤8 optional (client sends current UI
  lang, default `"de"`). Creates user, sets cookie, returns `201 {user}`.
- **Login:** email+password; wrong → `401 {error:"invalid"}`; success sets cookie, `{user}`.
- **Logout:** clears cookie, `{ok:true}`.
- **Guest identity (`POST /api/me`):** body optional `{id?, name?, city?, country?}`. If `id`
  matches an existing user → return it (200). Otherwise create user named
  `"<Adjective> <Noun> <10-99>"` (random from built-in lists), language `"de"`, no email →
  `201 {user}` (no session cookie). A guest id is therefore only durable if the client stores it.
- **Profile update (`PATCH /api/me`):** target = session user, else body `id` (guest). Updatable:
  `name` 2–60, `city` ≤80, `country` ≤80, `language` ∈ {`ar`,`de`}, `newPassword` 8–72 (requires
  `currentPassword` to verify if user already has a password hash; wrong → 403 `wrong_password`).
  Errors: 401 `not_authenticated`, 404 `unknown_user`, 400 `invalid_payload`.
- Client on logout: `POST /api/auth/logout`, delete `prefs.userId`, reload (new guest identity).
  Client "new demo identity": `POST /api/me {}`, `setUser`, invalidate all queries.
- When logged in and language changes: also `PATCH /api/me { language }` (best-effort).

### 3.2 Listings
- **Create** (`POST /api/listings`): requires existing `userId`, valid category (resolve by `path`
  → `slug` → last path segment). `price` clamped to 0 when `priceType` ∈ {`free`,`swap`}. Returns
  `201 {listing}`.
- **Edit** (`PATCH /api/listings/[id]`): all fields optional; any subset may be sent; `status` ∈
  {active, sold, deleted}. Same validation ranges as create. Category re-resolved as above.
  Does **not** zero price for free/swap (client must send `price: 0`; known gap).
- **Soft delete** (`DELETE`): status → `deleted`; hidden from feeds, detail (404), favorites.
  `status: "all"` filter includes only `active` + `sold`, never `deleted`.
- **View counter:** `POST /api/listings/[id]/view` increments atomically. Client calls it **once
  per listing id per mount** (ref-guarded), then refreshes detail.
- **Similar ads:** same `categoryId`, `status=active`, `id != current`, order `featured desc,
  createdAt desc`, limit 6.
- **Feed query filters:** `q` (case-insensitive contains on title, description, city, country),
  `category` (node + direct children slugs), `conditions` (comma list), `min`, `max` (price),
  `location` (city exact), `country` (country), `sellerId`, `excludeId`, `featured=1`,
  `status` (default `active`), `sort` (`newest` default | `price_asc` | `price_desc` | `popular`),
  `page` (default 1), `pageSize` (default 24, max 48).
  `popular` = order by `views desc` (tie-break newest).
- **Display rules:** price shown via `displayPrice(listing, displayCurrency)` — free → localized
  "Free", swap → localized "Swap", same currency → formatted as-is, else converted via EUR base.
  Badges: `featured` → "Top ad"; `status active` → "Available"; `status sold` → "Sold" overlay.

### 3.3 Favorites
- `POST /api/favorites {userId, listingId}` → toggle: if exists delete else create; return
  `{favorited, favoriteCount}`. `GET /api/favorites?userId=` → listing DTOs of non-deleted
  listings ordered by favorite `createdAt desc` (each `isFavorite=true`).
- Client optimistic flip of `isFavorite`/`favoriteCount` in listings infinite cache and detail
  cache, then invalidates favorites/listings/listing.

### 3.4 Conversations & messages
- **Start/open** (`POST /api/conversations {listingId, buyerId}`): 404 if listing missing/deleted;
  400 `"This is your own ad"` if seller == buyer; 400 `"Unknown user"` if buyer unknown; upsert by
  `(listingId, buyerId)` (create with seller = listing.sellerId); returns `{conversationId}` (200).
- **List** (`GET /api/conversations?userId=`): conversations where user is buyer or seller,
  ordered `lastMessageAt desc`. Each item: `viewerRole`, `otherUser {id,name,isDemoSeller}`,
  listing summary `{id,title,price,currency,priceType,image (first image),city,country,status}`,
  last message (limit 1, `senderName`), `unreadCount` = messages from the other user with
  `createdAt > myReadAt` (if myReadAt null → all messages from other user), `lastMessageAt`.
- **Detail** (`GET /api/conversations/[id]?viewerId=`): 400 if no viewerId; 404; 403
  `"Not a participant"`. Marks viewer's `buyerReadAt`/`sellerReadAt = now`. Returns conversation
  (listing summary with seller, viewerRole, otherUser) + messages ascending with senderName.
- **Send** (`POST /api/conversations/[id]/messages {senderId, content}`): content trimmed 1–2000.
  `postMessage`: verify participant; create message; update `lastMessageAt` and sender's
  read-at; broadcast `message` to `conv:{id}` and `conversations-updated` to `user:{buyer}` and
  `user:{seller}` (best-effort HTTP /emit). Returns `201 {message, reply}`.
- **Demo-seller auto-reply:** if sender is the buyer and the other participant has
  `isDemoSeller=true`: take last 8 messages ascending as chat history (buyer → role `user`,
  everyone else → `assistant`), call LLM `generateSellerReply`; on null/error use
  `fallbackSellerReply` (regex rules: available/sold/verfügbar; price/offer/nego; ship/versand;
  condition/zustand; greeting → greeting template; else generic). Reply is stored as a message
  from the seller (`reply`), `lastMessageAt` and `sellerReadAt` updated, broadcasts `message`
  for the reply (and conversations-updated). Client shows "waiting for reply" state while pending.
- **Chat service (Socket.IO, port 3003, path `/`, CORS `*`):** pingTimeout 60 s, pingInterval 25 s.
  REST: `GET /health` → `{ok:true,service:"chat-service"}`; `POST /emit {room, event, data}` →
  `io.to(room).emit(event, data)` (400 invalid, 404 unknown event route). Socket events from
  clients: `join {room}`, `leave {room}`, `typing {room,userId,name}`, `typing-stop {room,userId}`.
  Typing is relayed to everyone else in the room. Rooms: `conv:{conversationId}`, `user:{userId}`.
  Server→client events: `message` (MessageDTO incl. conversationId), `conversations-updated`
  (`{conversationId}`), `typing {room,userId,name}`, `typing-stop {room,userId}`.
- **Client realtime fallback:** conversations list refetched every 20 s; thread refetched after
  send and when a socket `message` arrives for its conversation; typing state expires after
  3.5 s; typing emitted throttled at most once per 1.5 s; typing-stop on input blur.

### 3.5 AI price suggestion (`POST /api/ai/price`)
Input: `{title 1–120, categorySlug, categoryName, condition: new|like_new|good|used,
currency: EUR|USD|GBP, description? ≤1000}` → `{suggestion: PriceSuggestionDTO}`.
LLM prompt asks for strict JSON `{min,max,suggested}`; validated (numbers > 0, min ≤ suggested ≤ max)
else heuristic:
- `CATEGORY_BASE_PRICE`: electronics 300, computers 700, vehicles 12000, bicycles 400,
  furniture 200, home 80, fashion 60, music 350, baby 120, sports 90, pets 150, free 0, default 100.
  (Lookup is by exact key against whichever category slug the client sends — the client currently
  sends the selected node's full slug, so only matching root slugs hit; otherwise default 100.)
- `CONDITION_MULTIPLIER`: new 1.0, like_new 0.8, good 0.6, used 0.4.
- `mid = round(base × mult)`; `min = max(1, round(mid × 0.75))`; `max = round(mid × 1.25)`;
  `suggested = mid`; `source: "heuristic"`.

### 3.6 Gold, silver and FX ticker (`GET /api/gold-price`)
Constants: `GRAMS_PER_OUNCE = 31.1034768`; purity 21K = 0.875, 24K = 0.999/1.0 (UI shows 875/999).
In-process cache TTL 60 s. Upstream timeouts 6 s.

Gold/silver fallback chain:
1. `goldprice.org` (XAU/XAG USD per ounce); circuit breaker: on failure skip for 10 minutes.
2. `gold-api.com` (`/v1/price/XAU`, `/v1/price/XAG`) + Binance `PAXGUSDT` 24h ticker for gold
   change %, request both XAU & XAG.
3. Yahoo Finance futures `GC=F` (gold) and `SI=F` (silver) + chart prev close.
4. Latest DB snapshots (`GoldPriceSnapshot`) marked stale.
5. Built-in constants: XAU 3887.6, XAG 48.65 (marked stale).

Change vs reference: reference close from a snapshot ≥18 h old (preferred, within 60 h window) else
oldest snapshot ≤5 min old; `changePct24h = (usdPerOunce − referenceClose)/referenceClose×100`.

FX chain: `frankfurter.dev` (USD base → EUR, GBP) → `open.er-api.com/v6/latest/USD` → static
EUR 0.905, GBP 0.756. SYP: `open.er-api.com` `rates.SYP` → static 12800 (`sypStale=true` if
fallback). Snapshots: persist at most once per 55 s, retention 8 days.

DTO: `gold`/`silver` = `{usdPerOunce, usdPerGram (= ounce/31.1034768), changePct24h?, referenceClose?, referenceAt?}`,
`rates {EUR, GBP}` per USD, `sypPerUsd`, `sypStale`, `source`, `fxSource`, `fetchedAt`, `stale`.
Client shows 21K price per gram in the user's display currency:
`pricePerGram(21K) = usdPerOunce / 31.1034768 × 0.875 × rate(displayCurrency)` (USD rate = 1);
SYP uses `sypPerUsd`. Refresh: client every 60 s + on window focus; pill compact under 420 px.

### 3.7 Currency
Static EUR-based conversion table used for listing prices:
`EUR 1, USD 1.09, GBP 0.85, SYP 133` (note: different from live ticker FX). Selectable display
currencies `CURRENCIES = ["SYP","USD","EUR"]`. Symbols: EUR €, USD $, GBP £, SYP `ل.س`.
`convert(amount, from, to) = amount / rate[from] × rate[to]`. Format: SYP → whole number + `ل.س`;
others via `Intl.NumberFormat("en-US", {style:"currency", currency})` with maximumFractionDigits 0
when integral, else 2. `displayPrice` handles free/swap labels and same-currency pass-through.

### 3.8 Geo data
- 5 regions (`REGIONS`, `middle_east` first): middle_east, europe, asia, africa, americas —
  labels/flags in i18n (`region.*`).
- `COUNTRIES_DATA`: 74 countries, each `{name, code (ISO-2), currency, region, cities: string[]}`;
  396 cities total. `ACTIVE_COUNTRY_NAMES = ["Syria","Germany"]` → `ACTIVE_COUNTRIES`,
  `ACTIVE_CITIES` (170), `GLOBAL_CITIES`.
- Helpers: `findCity(city)` → first country containing it; `findCountry(name)`; `flagEmoji(code)`
  (regional indicator emoji); `citiesOf(country)`.
- `place-names.ts`: localized names for `en,de,ar,tr,fr,es`; `countryName`, `cityName`,
  `placeLabel(city, country, lang)` → `"City, Country"` collapsing duplicates.
- Location state: `{location: city|null, locationCountry: country|null}`. Cases: Worldwide (both
  null) → feed unfiltered; whole country (city null, country set) → country filter; city (and its
  country) → `location` filter (city). City selection auto-resolves country. Default after
  login/registration: if user has `country` and `!locationTouched` → whole-country feed.

### 3.9 Category taxonomy (`src/lib/category-tree.ts`)
- 16 top-level nodes: `electronics, phones-tablets, computers, fashion, vehicles, property,
  services, diy-tools, kitchen-dining, animals, agriculture, food, furniture, lessons, sports, free`
  → 78 depth-2 → 62 depth-3 = **156 nodes**. Every node: `slug` (last segment), `path[]`,
  `depth`, `names {en,de,ar}`, `icon` (root icons: Smartphone, Laptop, Car, Bike, Armchair,
  Flower2, Shirt, Guitar, Baby, Dumbbell, PawPrint, Gift, Folder, Tag, Sprout, Apple, Wrench,
  Building2, GraduationCap, Hammer, Tablet, UtensilsCrossed — mapped via `lib/icons.ts`, fallback
  `ImageIcon`).
- `listingCategorySlug(node)` = `slug` for depth 1 else `path.join("/")`; this equals the DB
  `Category.slug`/`path`. `CATEGORY_BY_PATH`, `CATEGORY_BY_SLUG`, `ALL_CATEGORY_NODES`,
  `CATEGORY_OPTIONS` (flattened parent-before-child).
- `categorySlugsForFilter(value)` returns node + direct children slugs (web behavior; see gap #3).
- Category display name (UI): `node.names[lang] || node.names.en || dict["category."+slug] || slug`.
- Category tree picker: collapsed branch click expands; expanded branch click selects; leaf click
  selects; shows counts and guide lines; optional "All categories" row.

### 3.10 Formatting helpers
- `timeAgo(date, lang)` via date-fns (`de`, `ar` locales).
- `formatDateTime` en-GB style; chat bubble timestamps `HH:mm`.
- `initials(name)`; `avatarColor(name)` → one of 8 tailwind colors hashed by name.
- `formatViews(n)` → `"1.2k"` style; condition labels new/like_new/good/used; price type labels
  fixed/negotiable/free/swap.

### 3.11 Image pipeline
- Client picks up to **6** images; each file read via FileReader → canvas resize so max edge
  = 1000 px → `toDataURL("image/jpeg", 0.75)`. First image = cover. Removable in editor.
- Server stores JSON array; accepts ≤8 images, each ≤4,000,000 chars.

## 4. End-to-end data flows

1. **App start:** prefs → GET /api/me (session) or POST /api/me (guest, with persisted id) → set
   UI prefs/dir → load categories, first listings page, gold price (all parallel) → connect socket
   and join `user:{id}`.
2. **Home:** location + optional prefs → featured (`featured=1, pageSize=8`) and latest
   (`pageSize=20, sort=newest`) queries with viewerId; infinite "Load more" via `page`.
3. **Search:** store `searchQuery` (debounced 120 ms) + filters → `GET /api/listings` →
   grid with `pageSize=24`; sort select; active filter chips.
4. **Detail:** `GET /api/listings/{id}?viewerId=` → render; `POST .../view` once; similar ads
   included in response; "Chat with seller" → `POST /api/conversations` → navigate chats with id.
5. **Post/Edit:** form → (optional `POST /api/ai/price`) → `POST /api/listings` or
   `PATCH /api/listings/{id}` → invalidate listings/categories → navigate to detail.
6. **My Ads:** `GET /api/listings?sellerId&status=all&sort=newest&pageSize=48` → status PATCH,
   edit (navigate post view with editListingId), delete (DELETE after confirm).
7. **Favorites:** toggle via POST, optimistic cache update, favorites list GET.
8. **Chat:** list GET (20 s poll) → thread GET (marks read) → send POST → invalidate → polling/
   socket refresh; demo-seller reply returned in send response.
9. **Ticker:** GET /api/gold-price on mount, every 60 s, on focus; dropdowns read same cached query.

## 5. i18n keys

- Active languages: `ar` (RTL), `de`; fallback `en`; 336 keys each (incl. `lang.*`,
  `currency.*`, `region.*`, `pricetype.*`, `category.*` section labels, error strings for auth,
  validation toasts for post ad, empty states, safety tips, footer text).
- The authoritative key/value tables are `src/lib/i18n/en.ts`, `de.ts`, `ar.ts`. **Copy them
  verbatim into Android string resources** (`values/strings.xml` = German default,
  `values-ar/strings.xml` = Arabic; keep an English fallback resource set if desired) rather than
  re-translating. Placeholders use `{name}` → Android `%1$s`. Pluralization does not exist.
- The Android app should also bundle `category-tree.ts`, `cities.ts` and `place-names.ts` data as
  generated Kotlin objects or JSON assets (asset is preferred; see prompt P2).
