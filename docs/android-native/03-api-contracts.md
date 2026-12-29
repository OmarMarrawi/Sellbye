# 03 — API Contracts (REST + Realtime)

Base URL (dev): `http://<host>:3000`. All endpoints are JSON (`Content-Type: application/json`),
`dynamic = "force-dynamic"` (no caching). Timestamps are ISO-8601 strings. Errors are
`{"error": "<message-or-code>"}`. Pagination is `page` (1-based) + `pageSize`.

**Auth today:** session cookie `sellbye_session` (httpOnly) is only read by `GET /api/me` and
`PATCH /api/me`. Every other endpoint takes the acting user id from the request (body/query).
For Android, the backend hardening task (prompt P12) adds `Authorization: Bearer <token>` and
derives identity server-side while keeping these response shapes.

## 1. Endpoint index

| Method | Path | Purpose |
|---|---|---|
| GET | `/api` | health greeting |
| POST | `/api/auth/register` | create account + session |
| POST | `/api/auth/login` | login + session |
| POST | `/api/auth/logout` | clear session |
| GET | `/api/me` | current session user |
| POST | `/api/me` | get-or-create guest identity |
| PATCH | `/api/me` | update profile / password |
| GET | `/api/categories` | category tree with counts |
| GET | `/api/listings` | feed / search (paginated) |
| POST | `/api/listings` | create listing |
| GET | `/api/listings/[id]` | detail + similar |
| PATCH | `/api/listings/[id]` | edit fields / status |
| DELETE | `/api/listings/[id]` | soft delete |
| POST | `/api/listings/[id]/view` | increment view count |
| GET | `/api/favorites` | user's favorites as listings |
| POST | `/api/favorites` | toggle favorite |
| GET | `/api/conversations` | inbox list |
| POST | `/api/conversations` | find-or-create conversation |
| GET | `/api/conversations/[id]` | thread + mark read |
| POST | `/api/conversations/[id]/messages` | send message (+auto reply) |
| POST | `/api/ai/price` | price suggestion |
| GET | `/api/gold-price` | gold/silver/FX ticker |
| WS | Socket.IO `:3003` | realtime rooms/events |

---

## 2. Health

`GET /api` → `200 {"message":"Hello, world!"}`

## 3. Auth

### POST /api/auth/register
Request:
```json
{ "name": "Sara", "email": "sara@example.com", "password": "secret123",
  "city": "Berlin", "country": "Germany", "language": "de" }
```
Validation: `name` 2–60; `email` valid + lowercased ≤120; `password` 8–72;
`city`/`country` ≤80 optional (default `""`); `language` ≤8 optional (client sends `de`/`ar`).
Response `201`: `{"user": UserDTO}` + `Set-Cookie: sellbye_session=<token>; HttpOnly; SameSite=Lax; Path=/; Max-Age=2592000`.
Errors: `400 {error: <first zod message>}`, `409 {error:"email_in_use"}`, `500 {error:"server_error"}`.

### POST /api/auth/login
Request: `{ "email": "...", "password": "..." }` (email lowercased/trimmed).
Response `200`: `{"user": UserDTO}` + session cookie.
Errors: `400 {error: <zod>}`, `401 {error:"invalid"}`, `500 {error:"server_error"}`.

### POST /api/auth/logout
No body → `200 {"ok":true}` + cookie cleared (`Max-Age=0`).

`UserDTO`: `{id, name, email: string|null, city, country, language, isDemoSeller, createdAt}`.

## 4. Me

### GET /api/me
Reads session cookie → `200 {"user": UserDTO}`; else `401 {error:"not_authenticated"}`; `500 {error:"server_error"}`.

### POST /api/me
Body (optional, invalid body treated as `{}`): `{id?, name? (1–60), city? (≤80), country? (≤80)}`.
Logic: if `id` matches an existing user → `200 {"user"}` (idempotent). Otherwise (or if `id` given
but not found → creates new) create a demo user: `name = "<Adjective> <Noun> <10..99>"`
(Adjectives: Swift, Sunny, Clever, Bold, Kind, Lucky, Bright, Nimble, Cosmo, Mellow, Zesty, Noble;
Nouns: Otter, Fox, Falcon, Panda, Lynx, Heron, Badger, Wolf, Dolphin, Tiger, Koala, Raven),
`language:"de"`, `isDemoSeller:false`, no email/password → `201 {"user"}`. **No session cookie.**

### PATCH /api/me
Target: session user if cookie valid, else `body.id`.
Body: `{id?, name? (2–60), city? (≤80), country? (≤80), language? ∈ {"ar","de"},
currentPassword?, newPassword? (8–72)}`.
Rules: `newPassword` requires `currentPassword` to verify if the user already has a password hash
(mismatch → `403 {error:"wrong_password"}`); if user has no password hash, `newPassword` sets one.
Response `200 {"user"}`. Errors: `400 {error:"invalid_payload"}`, `401 {error:"not_authenticated"}`,
`404 {error:"unknown_user"}`, `403 {error:"wrong_password"}`, `500 {error:"server_error"}`.

## 5. Categories

### GET /api/categories
Response `200 {"categories": CategoryDTO[]}` — roots (depth 1) with nested `children`.
`CategoryDTO = {id, slug, name (names.en || name), names:{en,de,ar}, icon, path, depth, count, children[]}`.
`count` = number of **active** listings in that exact category (not rolled up). Sorted by path/slug.
Errors: `500 {error:"Could not load categories"}`.

## 6. Listings

### GET /api/listings
Query params (all optional):
| Param | Meaning |
|---|---|
| `page` | default 1 |
| `pageSize` | default 24, max 48 |
| `q` | substring match (case-insensitive) on title/description/city/country |
| `category` | category path or slug; expands to node + direct children slugs |
| `conditions` | comma list of `new,like_new,good,used` |
| `min`, `max` | numeric price bounds |
| `location` | exact city match |
| `country` | exact country match |
| `sellerId` | seller filter |
| `excludeId` | exclude listing |
| `featured` | `1` → only featured |
| `status` | `active` (default) / `sold` / `all` (active+sold; never deleted) |
| `sort` | `newest` (default) / `price_asc` / `price_desc` / `popular` (views desc, then newest) |
| `viewerId` | marks `isFavorite` |

Response `200`: `ListingsPageDTO {items: ListingDTO[], total, page, pageSize, hasMore}`.
Errors: `500 {error:"Could not load listings"}`.

### POST /api/listings
```json
{ "userId":"...", "title":"...", "description":"...", "price": 120.5,
  "currency":"USD", "priceType":"fixed", "condition":"good",
  "categorySlug":"electronics/phones/smartphones", "city":"Berlin", "country":"Germany",
  "images":["data:image/jpeg;base64,..."], "delivery": true }
```
Zod: `userId` min 1; `title` trimmed 3–100; `description` trimmed 10–5000; `price` 0–10,000,000;
`currency` EUR/USD/GBP/SYP; `priceType` fixed/negotiable/free/swap; `condition` new/like_new/good/used;
`categorySlug` resolved by `path` → `slug` → last segment; `city`/`country` trimmed 1–80;
`images` array ≤8 of strings 1–4,000,000 chars (default `[]`); `delivery` boolean.
`price` is forced to `0` when `priceType` is `free` or `swap`.
Response `201 {"listing": ListingDTO}`.
Errors: `400 {error:"Invalid payload" | "Unknown user" | "Unknown category"}`, `500`.

### GET /api/listings/[id]?viewerId=
Response `200 {"listing": ListingDTO, "similar": ListingDTO[]}` (similar: same category, active,
not self, ≤6, order featured desc, createdAt desc). Errors: `404 {error:"Listing not found"}`
(also for status `deleted`), `500`.

### PATCH /api/listings/[id]
```json
{ "userId":"...", "status":"sold", "title":"...", "price": 0, "priceType":"free", "...": "any subset" }
```
All fields optional except `userId`; same ranges as create; `status ∈ active|sold|deleted`.
Category re-resolved as in create. **No price-zero normalization here** (send `price: 0` yourself).
Response `200 {"listing": ListingDTO}` (isFavorite computed with `userId`).
Errors: `400 {error:"Invalid payload" | "Category not found"}`, `404 {error:"Listing not found"}`,
`403 {error:"Not your listing"}`, `500`.

### DELETE /api/listings/[id]?userId=
Soft delete (`status:"deleted"`). Response `200 {"ok":true}`.
Errors: `400 {error:"userId required"}`, `404 {error:"Listing not found"}`, `403 {error:"Not your listing"}`, `500`.

### POST /api/listings/[id]/view
No body → `200 {"views": <new count>}`. Errors: `404 {error:"Listing not found"}`, `500`.

## 7. Favorites

### GET /api/favorites?userId=
`200 {"items": ListingDTO[]}` (only non-deleted, order by favorite createdAt desc, each
`isFavorite:true`). Errors: `400 {error:"userId required"}`, `500`.

### POST /api/favorites
Request `{ "userId":"...", "listingId":"..." }`. Toggles. Response `200 {"favorited": true|false, "favoriteCount": <n>}`.
Errors: `400` invalid payload, `404` listing not found, `500`.

## 8. Conversations

### GET /api/conversations?userId=
Response `200 {"items": ConversationListItemDTO[]}` ordered `lastMessageAt desc`.
```
ConversationListItemDTO = {
  id, viewerRole: "buyer"|"seller",
  otherUser: { id, name, isDemoSeller },
  listing: { id, title, images: string[], price, currency, priceType, status },
  lastMessage: { id: "last-<convId>", conversationId, senderId, senderName, content, createdAt } | null,
  unreadCount, lastMessageAt
}
```
Errors: `400 {error:"userId required"}`, `500 {error:"Could not load conversations"}`.

### POST /api/conversations
Request `{ "listingId":"...", "buyerId":"..." }` → find-or-create (unique `[listingId, buyerId]`,
seller = listing.sellerId). Response `200 {"conversationId":"..."}`.
Errors: `400 {error:"Invalid payload" | "This is your own ad" | "Unknown user"}`,
`404 {error:"Listing not found"}`, `500 {error:"Could not open conversation"}`.

### GET /api/conversations/[id]?viewerId=
Marks viewer's read timestamp = now. Response `200`:
```
{ "conversation": ConversationListItemDTO (same shape; in practice lastMessage is null here
    because the detail query does not include messages, unreadCount: 0, listing has no city/country),
  "messages": [ { id, conversationId, senderId, senderName, content, createdAt } ]  // ascending
}
```
Errors: `400 {error:"viewerId required"}`, `404 {error:"Conversation not found"}`,
`403 {error:"Not a participant"}`, `500 {error:"Could not load conversation"}`.

### POST /api/conversations/[id]/messages
Request `{ "senderId":"...", "content":"..." }` (`content` trimmed 1–2000).
Response `201`: `{"message": MessageDTO, "reply": MessageDTO | null}` — `reply` is the demo-seller
auto-reply when applicable. Side effects: read-timestamps updated, socket broadcasts (below).
Errors: `400 {error:"Invalid message"}`, `404 {error:"Conversation not found"}`,
`403 {error:"Not a participant of this conversation"}` (also 404/403 derived from error text),
`500 {error: <message>}`.

`MessageDTO = {id, conversationId, senderId, senderName, content, createdAt}`.

## 9. AI price

### POST /api/ai/price
Request:
```json
{ "title":"iPhone 13 128GB", "categorySlug":"electronics/phones/smartphones",
  "categoryName":"Smartphones", "condition":"good", "currency":"USD", "description":"optional" }
```
Zod: `title` 1–120; `categorySlug` min 1; `categoryName` min 1; `condition` new/like_new/good/used;
`currency` EUR/USD/GBP (no SYP); `description` ≤1000 optional.
Response `200 {"suggestion": {min, max, suggested, currency, source: "ai"|"heuristic"}}`.
Errors: `400 {error:"Invalid payload"}`, `500`.

## 10. Gold price

### GET /api/gold-price
Response `200`:
```json
{
  "gold":   { "usdPerOunce": 3887.6, "usdPerGram": 125.0, "changePct24h": 0.42,
              "referenceClose": 3871.3, "referenceAt": "2026-12-20T10:00:00.000Z" },
  "silver": { "usdPerOunce": 48.65, "usdPerGram": 1.56, "changePct24h": null,
              "referenceClose": null, "referenceAt": null },
  "rates": { "EUR": 0.905, "GBP": 0.756 },
  "sypPerUsd": 12800,
  "sypStale": false,
  "source": "gold-api.com", "fxSource": "frankfurter.dev",
  "fetchedAt": "2026-12-21T09:00:00.000Z", "stale": false
}
```
Optional fields may be omitted/null. Errors: unlikely (constants fallback); still handle non-2xx.

## 11. Socket.IO realtime service (port 3003, path `/`)

Transport: Socket.IO v4, CORS `*`, `pingInterval 25000`, `pingTimeout 60000`.
Web currently connects to `io("/?XTransformPort=3003")` (same-origin gateway rewrites to port 3003).
For Android use an explicit configurable websocket base URL (e.g. `wss://api.sellbye.app` with
Socket.IO), or skip sockets and rely on polling.

Client → server events:
| Event | Payload | Effect |
|---|---|---|
| `join` | `{room}` | socket joins room |
| `leave` | `{room}` | socket leaves room |
| `typing` | `{room, userId, name}` | relayed to others in room as `typing` |
| `typing-stop` | `{room, userId}` | relayed to others in room as `typing-stop` |

Server → client events:
| Event | Payload | Meaning |
|---|---|---|
| `message` | `{ conversationId, message: MessageDTO }` | new message in conversation |
| `conversations-updated` | `{ conversationId }` | inbox ordering/unread changed |
| `typing` | `{ room, userId, name }` | someone is typing |
| `typing-stop` | `{ room, userId }` | someone stopped typing |

Rooms: `conv:{conversationId}` (thread), `user:{userId}` (inbox). Client joins `user:{selfId}` at
app start and `conv:{id}` for each conversation in inbox / open thread.

Internal HTTP API on 3003 (used by Next backend, not by clients):
- `GET /health` → `{ok:true, service:"chat-service"}`
- `POST /emit` body `{room, event, data}` → `io.to(room).emit(event, data)`; `400` valid JSON with
  room+event string required, `404` other paths.

## 12. Kotlin data model sketch (kotlinx.serialization)

```kotlin
@Serializable data class UserDto(val id: String, val name: String, val email: String? = null,
  val city: String = "", val country: String = "", val language: String = "de",
  val isDemoSeller: Boolean = false, val createdAt: String)

@Serializable data class NamesDto(val en: String = "", val de: String = "", val ar: String = "")
@Serializable data class CategoryDto(val id: String, val slug: String, val name: String,
  val names: NamesDto = NamesDto(), val icon: String = "", val path: String = "",
  val depth: Int = 1, val count: Int = 0, val children: List<CategoryDto> = emptyList())

@Serializable data class CategoryRefDto(val id: String, val slug: String, val name: String,
  val icon: String = "", val path: String = "", val depth: Int = 1)
@Serializable data class SellerDto(val id: String, val name: String, val city: String = "",
  val country: String = "", val isDemoSeller: Boolean = false)

@Serializable data class ListingDto(val id: String, val title: String, val description: String,
  val price: Double, val currency: String, val priceType: String, val condition: String,
  val city: String, val country: String, val images: List<String> = emptyList(),
  val status: String = "active", val views: Int = 0, val featured: Boolean = false,
  val delivery: Boolean = false, val createdAt: String, val updatedAt: String,
  val category: CategoryRefDto, val seller: SellerDto,
  val favoriteCount: Int = 0, val isFavorite: Boolean = false)

@Serializable data class ListingsPageDto(val items: List<ListingDto>, val total: Int,
  val page: Int, val pageSize: Int, val hasMore: Boolean)

@Serializable data class MessageDto(val id: String, val conversationId: String,
  val senderId: String, val senderName: String, val content: String, val createdAt: String)

@Serializable data class OtherUserDto(val id: String, val name: String, val isDemoSeller: Boolean = false)
@Serializable data class ConversationListingDto(val id: String, val title: String,
  val images: List<String> = emptyList(), val price: Double, val currency: String,
  val priceType: String, val status: String)

@Serializable data class ConversationListItemDto(val id: String, val viewerRole: String,
  val otherUser: OtherUserDto, val listing: ConversationListingDto,
  val lastMessage: MessageDto? = null, val unreadCount: Int = 0, val lastMessageAt: String)

@Serializable data class ConversationDetailDto(val conversation: ConversationListItemDto,
  val messages: List<MessageDto>)

@Serializable data class SendMessageResultDto(val message: MessageDto, val reply: MessageDto? = null)
@Serializable data class PriceSuggestionDto(val min: Double, val max: Double,
  val suggested: Double, val currency: String, val source: String)
@Serializable data class MetalQuoteDto(val usdPerOunce: Double, val usdPerGram: Double,
  val changePct24h: Double? = null, val referenceClose: Double? = null, val referenceAt: String? = null)
@Serializable data class FxRatesDto(val EUR: Double = 1.0, val GBP: Double = 1.0)
@Serializable data class GoldPriceDto(val gold: MetalQuoteDto, val silver: MetalQuoteDto,
  val rates: FxRatesDto, val sypPerUsd: Double, val sypStale: Boolean = false,
  val source: String = "", val fxSource: String = "", val fetchedAt: String,
  val stale: Boolean = false)
```

Use `@Serializable` + `Json { ignoreUnknownKeys = true; coerceInputValues = true }`.

## 13. Targets for backend hardening (Android milestones, see P12)

Keep URL paths and response bodies backward compatible; add:
1. `Authorization: Bearer <session-token>` accepted everywhere; identity resolved from token.
2. Token returned in JSON on login/register (`{user, token}`) in addition to cookie.
3. Multipart image upload endpoint (`POST /api/uploads`) returning hosted URLs; raise `images`
   limit check to accept both URLs and data URLs during transition.
4. Proper status codes / error codes; rate limiting on auth, messages, uploads, AI.
5. Descendant-aware category filter (`category.path == slug OR startsWith(slug + "/")`) and rolled-up
   or clearly defined category counts.
6. `PATCH /api/listings/[id]` normalizes `price=0` for `free`/`swap`.
7. FCM device-token registration (`POST /api/devices`) + push on new message (to other participant).
8. WebSocket endpoint with documented URL (no `XTransformPort` gateway trick) or SSE.
9. N+1 removal in `GET /api/conversations` (single grouped count query).
10. `GET /api/me` also returns `unreadTotal` optionally for bottom-nav badge cold start.
