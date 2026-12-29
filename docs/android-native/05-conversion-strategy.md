# 05 — Conversion Strategy

Goal: reach **feature parity** with the web app as a native Android application (Kotlin + Jetpack
Compose), with the same REST contracts and business rules, improved security and platform-native
UX. Every web view, API endpoint and business rule in files 01–04 must be accounted for.

## 1. Guiding principles

1. **Native UI, shared contracts.** UI is 100 % Compose; network DTOs mirror the JSON shapes in
   `03-api-contracts.md` exactly, so the existing web client keeps working during migration.
2. **Server stays the source of truth.** Marketplace data, auth, AI calls (LLM key) and ticker
   provider aggregation stay on the server. The app never embeds secrets or a local database copy
   of global data.
3. **Offline-friendly, not offline-first.** Room caches feeds, detail, favorites, conversations and
   messages for instant display and read-only offline use; writes require network.
4. **Secure by design without breaking parity.** Token auth, token-derived identity, HTTPS-only,
   encrypted storage — implemented on the backend while keeping the same endpoints.
5. **Testable slices.** Each phase ends with runnable app + automated tests + parity checklist
   updates; AI agents work prompt-by-prompt from `06-ai-prompts.md`.

## 2. Backend strategy decision

A Next.js + SQLite backend **cannot** run inside the Android app for a multi-user marketplace.
Two options:

| Criterion | **Option A (recommended): keep & harden existing Next.js backend** | **Option B: rebuild backend in Kotlin/Ktor** |
|---|---|---|
| Time to parity | Lowest — reuse all routes, AI, ticker, seeds | Highest — reimplement everything |
| Risk | Medium (tech debt to fix, Node hosting) | High (double rewrite) |
| Shared code with Android | Via duplicated DTOs in `shared` contract docs + tests | Kotlin multi-module shared models |
| Ops | Node/Bun + SQLite → migrate to Postgres + object storage for scale | JVM hosting, SQLite/Postgres |
| When to choose | Default path for this project | Only if the team wants a single Kotlin stack long-term or Node cannot be hosted |

### Option A — required backend work packages (P12a)
1. **Token auth:** accept `Authorization: Bearer <token>` on every endpoint (same HMAC token as
   cookie); resolve identity from token; keep guest flow (`POST /api/me` returns `{user, token}`).
   Return `token` in login/register JSON. Ignore client-supplied userId/viewerId/senderId when a
   token is present (mismatch → 403) so old web client keeps working during transition.
2. **Images:** `POST /api/uploads` (multipart, ≤ 6 files, ≤ 5 MB each, jpeg/png/webp) →
   `{urls: string[]}` stored on local disk/object storage; `images` accepts URLs. Keep data URLs
   accepted for web compatibility.
3. **Data integrity fixes:** `PATCH` price-zero for free/swap; descendant-aware category filter
   (`path == slug || path.startsWith(slug + "/")`); category count roll-up (optional, feature
   flag); remove N+1 in conversations; rate limiting; `secure` cookies behind HTTPS; real
   `AUTH_SECRET`; `image` URLs validation.
4. **Push (FCM):** device token endpoint + send FCM on new message (data payload with
   conversationId, senderName, content preview) when recipient has no active socket.
5. **Realtime deployment:** expose Socket.IO on a stable URL (e.g. `wss://api.sellbye.app`) without
   `XTransformPort`; document origin/CORS. If not feasible, Android uses polling only (still full
   parity because web already polls every 20 s).
6. **Hosting:** HTTPS domain, Postgres (or keep SQLite with backups), CDN for uploads, database
   migrations. Keep seed scripts (`seed.ts`, `seed-categories.ts`, `gold-seed.ts`) and port
   `seed-images.json` URLs to hosted copies.

### Option B — Kotlin/Ktor backend outline (if chosen)
- Ktor server (Netty), Exposed or jOOQ + HikariCP + Postgres, kotlinx.serialization models shared
  with the app module (`:shared:model`).
- Port: auth (scrypt or Argon2id), listings, favorites, conversations/messages, AI (HTTP client to
  same LLM provider, keys in env), gold-price aggregator with same fallback chain + scheduled job,
  category/geo/i18n seed loaders, WebSocket (Ktor `webSockets`) replacing Socket.IO or keep
  Socket.IO-compatible via netty-socketio.
- Parity is verified against the same contracts in `03-api-contracts.md` and the P13 acceptance
  tests. Expect 1.5–2× the Android-only effort.

**Recommendation:** Option A. The remainder of this document assumes Option A.

## 3. Target Android architecture

```
┌──────────────────────────── :app ────────────────────────────┐
│ MainActivity (edge-to-edge) · SellbyeNavHost · DI wiring      │
├─────────────── feature modules (UI = Compose + ViewModel) ───┤
│ :feature:home      :feature:search     :feature:detail        │
│ :feature:postad    :feature:chats      :feature:favorites     │
│ :feature:myads     :feature:account (auth/profile)            │
│ :feature:ticker (gold/SYP popovers, shared VM)                │
├─────────────────────── domain / data ─────────────────────────┤
│ :core:data    repositories + use cases + paging sources       │
│ :core:network Retrofit/OkHttp APIs + interceptors + Socket.IO │
│ :core:database Room entities/DAOs + converters                │
│ :core:datastore Preferences DataStore (prefs) + token store   │
│ :core:model   pure Kotlin domain models (or DTO mapping)      │
├───────────────────── shared foundation ───────────────────────┤
│ :core:designsystem theme, tokens, components, icons, fonts    │
│ :core:common  Result/AppError, formatters, currency, time     │
│ :core:i18n    string resources (de default, ar) + locale      │
└───────────────────────────────────────────────────────────────┘
```

Patterns:
- **MVVM + UDF:** each screen has `ViewModel` exposing `StateFlow<UiState>` (sealed/data class
  with loading/data/error/empty) and accepting events; composables are stateless.
- **Repositories** are the only access to network/db/datastore; `Flow`-based, offline-first for
  reads (emit Room data, refresh network, write back).
- **DI:** Hilt modules (`NetworkModule`, `DatabaseModule`, `RepositoryModule`, `DataStoreModule`).
  Base URL, WS URL, feature flags via BuildConfig fields + `local.properties`/gradle properties.
- **Error handling:** `ApiError` → sealed `AppError` mapped to localized messages (reuse existing
  error responses in `03-api-contracts.md`).
- **Concurrency:** coroutines + `Dispatchers.IO` for IO, `SupervisorJob`; flows collected with
  `stateIn(WhileSubscribed(5_000))`.
- **Pagination:** Paging 3 `RemoteMediator` for listings (page/pageSize/hasMore) with Room cache;
  simple append logic acceptable for chats/messages.

### 3.1 Dependency choices

| Need | Library |
|---|---|
| Compose BOM, Material3, Material Icons Extended, foundation, material3-window-size-class | Jetpack Compose |
| Navigation | androidx.navigation:navigation-compose (type-safe routes) |
| DI | com.google.dagger:hilt-android + KSP compiler |
| JSON | kotlinx-serialization-json + retrofit converter (or Ktor client content negotiation) |
| HTTP | Retrofit 2 + OkHttp 4 + logging-interceptor (debug only) |
| Images | io.coil-kt.coil3:coil-compose + coil-network-okhttp |
| DB | Room (KSP) + room-ktx |
| Paging | androidx.paging:paging-runtime + paging-compose |
| Prefs/Token | DataStore Preferences + androidx.security:security-crypto (or Tink-wrapped) |
| Background | WorkManager (ticker cache refresh, retry for failed sends optional) |
| Realtime | io.socket:socket.io-client (optional, only if WS deployed) |
| Push | Firebase Messaging (requires google-services.json — add in Phase 8) |
| Media | ActivityResult `PickVisualMedia`, CameraX optional (not in web parity), ExifInterface |
| Splash | androidx.core:core-splashscreen |
| Testing | JUnit4/5, MockK/Turbine, okhttp MockWebServer, Compose UI test, Robolectric, Room in-memory, Paging testing |
| Static analysis | ktlint + detekt + Android Lint in CI |

SDK: `minSdk 24`, `targetSdk 36`, `compileSdk 36`, Kotlin 2.1+, Java 17 toolchain, package
`com.sellbye.app` (keeps TWA package id / upgrade path). Version catalog `libs.versions.toml`.

## 4. Module-by-module conversion map

| Web source | Android target | Notes |
|---|---|---|
| `src/app/layout.tsx`, `globals.css`, `tailwind.config.ts` | `:core:designsystem` (Color.kt, Type.kt, Theme.kt, Shape.kt, tokens, components) | Port oklch tokens to `Color` (convert to sRGB); Geist/Mono/Kufi font files in `res/font` |
| `src/app/manifest.ts`, `public/icons`, `sw.js`, `offline.html` | Android launcher icons (adaptive), splash, `:core:network` offline interceptor | Manifest colors: use UI navy `#232F3E` for theme/splash to match app (not `#4f46e5`) |
| `src/store/app-store.ts` | `:core:datastore` `UserPrefsRepository` + `:core:session` `SessionRepository` | Prefs: currency, language, location, locationCountry, locationTouched, theme; ids: guestId, token |
| `src/lib/types.ts` | `:core:network` DTOs (`@Serializable`) + `:core:model` domain models + mappers | Keep DTO field names identical to JSON |
| `src/lib/api-client.ts` | `:core:network` Retrofit services + `ApiResult`/`safeApiCall` | Map `{"error": ...}` body to `ApiException(code, message, httpStatus)` |
| `src/hooks/use-marketplace.ts` | `:core:data` repositories (`ListingRepository`, `CategoryRepository`, `FavoriteRepository`, `ConversationRepository`, `TickerRepository`, `AiRepository`, `AuthRepository`, `UserRepository`) | One function per endpoint; caching policy matching staleTimes (categories 60 s, gold 55 s/60 s refresh, conversations 20 s poll) |
| `src/lib/auth.ts` (server) | Backend only; Android stores token | Never hash passwords on device |
| `src/lib/dto.ts` (`mapListing`) | `:core:network` mappers to domain + `:core:database` entities | `isFavorite` also derived locally from favorites table |
| `src/lib/currency.ts`, `format.ts` | `:core:common` `CurrencyFormatter`, `TimeAgoFormatter`, `AvatarColors` | Unit tests against web outputs |
| `src/lib/image.ts` | `:core:common` `ImageCompressor` + `:feature:postad` picker | Canvas resize → Bitmap downscale, EXIF rotate, JPEG 75 |
| `src/lib/i18n/*`, `hooks/use-i18n.ts` | `:core:i18n` resources + `LocalAppStrings`/`stringResource` + `LocalAppLocale` | Script-assisted copy of all 336 keys (P2). Category/place localized via data |
| `src/lib/category-tree.ts`, `seed-categories.ts` | `:core:data` asset `categories.json` (generated from TS) + repository | Or live from `GET /api/categories`; bundle only as offline fallback (icons map in `:core:designsystem`) |
| `src/lib/cities.ts`, `place-names.ts` | assets `countries.json`, `place-names.json` + `GeoRepository` | Generate JSON from TS sources via a small Bun script (deterministic) |
| `src/lib/ai.ts` | Server-side; client only `POST /api/ai/price` | Never embed LLM key |
| `src/lib/chat-socket.ts`, `broadcast.ts`, `chat-service.ts` | `:core:network` `ChatRealtimeClient` (optional) + `ConversationRepository` polling 20 s | Messages REST + polling guarantee parity without sockets |
| `mini-services/chat-service` | Backend deployment concern | See Option A #5 / P12 |
| `marketplace-app.tsx` | `:app` `SellbyeApp` + `AppViewModel` (bootstrap: prefs → session/guest → dir/locale → initial loads) | Show splash until ready; error screen with Retry |
| `header.tsx` | `:core:designsystem` `SellbyeTopBar` + `:feature:ticker` popovers + `:feature:account` profile menu + `:feature:location` picker | Compact: condensed actions; expanded: full cluster |
| `bottom-nav.tsx` | `:app` `SellbyeBottomBar` (compact) | Unread badge from ConversationRepository |
| `footer.tsx` | `:feature:home` / shared `SellbyeFooter` composable | Keep content parity; links navigate in-app |
| `brand.tsx` | `:core:designsystem` `BrandMark`, `BrandLogo` (vector drawable / Compose) | Create vector S mark |
| `listing-card.tsx` | `:core:designsystem` `ListingCard` + `ListingCardSkeleton` | Used in home/search/favorites/similar |
| `category-tree-picker.tsx` | `:core:designsystem` `CategoryTreePicker` | Expand/select semantics documented in 04 §3.2 |
| `gold-price-dropdown.tsx`, `syp-rate-dropdown.tsx` | `:feature:ticker` | Formula for 21K/24K per gram + currency conversion |
| `auth-dialog.tsx`, `profile-dialog.tsx` | `:feature:account` screens/dialogs (`AuthScreen`, `ProfileScreen`) | Prefer dedicated screens/bottom sheets on compact |
| `views/home-view.tsx` | `:feature:home` `HomeScreen` + `HomeViewModel` | Hero, categories, featured, latest paging |
| `views/search-view.tsx` | `:feature:search` `SearchScreen` + `SearchViewModel` | Debounce 120 ms; filter sheet; chips; paging |
| `views/listing-detail.tsx` | `:feature:detail` `DetailScreen` + `DetailViewModel` | Gallery pager + lightbox dialog; view count once |
| `views/post-ad-view.tsx` | `:feature:postad` `PostAdScreen` + `PostAdViewModel` | Create/edit; validation; AI suggest; image compression |
| `views/chats-view.tsx`, `chat-thread.tsx` | `:feature:chats` `ChatsScreen`, `ChatThreadScreen`/pane, `ChatsViewModel`, `ThreadViewModel` | Poll 20 s; read receipts; auto-reply waiting state; typing (if WS) |
| `views/favorites-view.tsx` | `:feature:favorites` `FavoritesScreen` | Room cache + refresh |
| `views/my-ads-view.tsx` | `:feature:myads` `MyAdsScreen` | Status toggles, edit, delete confirm |
| `android-twa/*` | Retire after native release (keep keystore for signing continuity; rotate secrets) | Optional: keep as fallback link |

## 5. Phased implementation plan

Each phase is independently reviewable. **Exit criteria** must be met before moving on.

### Phase 0 — Preparation (0.5–1 day)
- Freeze API contract (03), export data assets from TS: `categories.json` (156 nodes incl. names,
  icons, paths, depths), `countries.json`, `cities.json`, `place-names.json`, `strings-de.json`,
  `strings-ar.json`, `strings-en.json` (336 keys each).
- Collect brand assets: fonts (Geist, Geist Mono, Noto Kufi Arabic), logo vector, icon set
  (lucide → Compose `Icons`/vector drawables), palette conversion oklch → ARGB.
- Create Android project skeleton repo/folder `android-native/` (`com.sellbye.app`), CI
  (Gradle build + lint + unit tests), keystore handling (do NOT commit passwords).
- **Exit:** asset JSONs validated (counts 156/74/396/336); empty app builds and shows splash.

### Phase 1 — Foundation: design system + app shell (2–3 days)
- Gradle version catalog, multi-module skeleton, Hilt, BuildConfig base URLs.
- `:core:designsystem`: theme (light/dark), typography (incl. Arabic font switch), shapes,
  colors, common components (Button variants, Card, Badge/Chip, EmptyState, ErrorState,
  Skeleton/Shimmer, Avatar initials, BrandLogo, ListingCard static, CategoryTreePicker).
- `:core:i18n`: locales de/ar with RTL; `AppLocale` switching (AppCompatDelegate
  `setApplicationLocales` or `LocaleManager` on API 33+).
- `:app`: NavHost with 7 destinations, top bar stub, bottom bar (compact) with unread badge
  placeholder, footer, screen placeholders.
- **Exit:** navigation between all screens works in de + ar (RTL verified), light/dark toggles,
  screenshot tests for shell.

### Phase 2 — Data & network foundation (2–3 days)
- DTOs (03 §12), Retrofit services for all endpoints, OkHttp auth interceptor (Bearer + optional
  legacy ids), error mapping, Kotlinx serialization config.
- DataStore prefs + token/guest-id storage (encrypted). Room schema: listings (cache), favorites,
  categories, conversations, messages, gold snapshot cache. Migrations scaffolding.
- Repositories with unit tests using MockWebServer (one success + error path per endpoint).
- Bootstrap logic: prefs → session (`GET /api/me`) → guest (`POST /api/me {id}`) with retry/backoff
  → persist guestId/token; language/dir resolution; `GET /api/categories` caching.
- **Exit:** instrumentation-free unit tests green; app bootstraps to a home state with real data
  in logs.

### Phase 3 — Feed: Home, Search, ListingCard (3–4 days)
- Home: hero, search form, stat chips, category grid, featured carousel, latest paged grid
  (Paging 3 + Room), pull-to-refresh, skeleton/empty/error.
- Search: debounce 120 ms, category picker, conditions, price min/max, sort, active chips, filter
  bottom sheet (compact) / sidebar (expanded), paging 24, location/country filters from prefs.
- ListingCard with favorite toggle (optimistic + rollback), badges, converted price.
- Header: location picker (search, regions, countries, cities; active countries only), gold & SYP
  pills + popovers, profile menu.
- **Exit:** parity matrix F1–F5 pass; manual test in Syria (SYP) & Germany (EUR) locations.

### Phase 4 — Detail, favorites, account, my ads (3–4 days)
- Detail: gallery pager + lightbox, info, price panel, share sheet, view counter once, seller
  card, safety tips, similar carousel, sold/own-ad states, deep link `listing/{id}`.
- Favorites screen; My Ads with status toggle, delete confirm, edit navigation.
- Auth screen (login/register validation + error mapping), Profile screen (profile edit, password
  change), logout/new guest identity flows, location follow on login.
- **Exit:** parity F6–F11 pass; account flows tested against live dev backend.

### Phase 5 — Post/Edit ad + AI price (2–3 days)
- Photo picker (max 6), compression, reorder? (web parity: first = cover, remove; optional
  reorder is a nice-to-have), previews.
- Form fields, category picker, condition/priceType, price + currency, delivery, country/city
  linking, validation messages, AI suggest button with hint.
- Create/edit submit (PATCH with all fields; price 0 for free/swap), success → detail, cache
  invalidation.
- **Exit:** F12–F14 pass incl. edit round-trip and AI suggestion.

### Phase 6 — Chats (3–4 days)
- Inbox with polling 20 s, unread badges (bottom nav total too), read marking on thread open.
- Thread: bubbles, timestamps, auto-scroll, composer (2000), send with restore-on-error, waiting
  state for demo-seller reply, start conversation from detail.
- If backend WS ready: Socket.IO client join rooms/typing/events; else polling-only parity and
  optional WorkManager foreground refresh while thread open.
- (If Option A #4 done) FCM push for background messages + notification tap deep link.
- **Exit:** F15–F17 pass; conversation with demo seller returns AI reply displayed.

### Phase 7 — Polish, offline, performance (2–3 days)
- Room offline reads for home/search/favorites/chats + offline banner; retry affordances.
- Baseline profile, R8 shrinking, startup optimization, image caching, Compose stability
  (immutable models, `derivedStateOf`), list keys, jank check via Macrobenchmark.
- Accessibility pass (TalkBack labels, font scale, contrast, RTL), animation timing parity.
- Analytics/crash reporting optional (Firebase Crashlytics) — only if approved.
- **Exit:** cold start < 1.5 s (mid device), no jank in feed scroll trace, test matrix passes.

### Phase 8 — QA, release, cut-over (1–2 days)
- Full manual test matrix (devices compact/expanded, Android 7/10/13/15/16, de/ar, light/dark,
  SYP/USD/EUR, Syria/Germany/Worldwide, online/offline).
- Automated: unit, Compose UI, screenshot, backend contract tests.
- Play Store: listing, icon/feature graphic (use new palette), `assetlinks.json` if deep links
  use App Links (custom domain `sellbye.app` recommended), Data Safety form (see 07), privacy
  policy, content rating, signing with release keystore (rotate old TWA keys if exposed).
- Internal testing track → closed → production staged rollout; keep TWA available until adoption.
- **Exit:** Play internal testing approved; P13 acceptance checklist all green.

Estimated total for Option A + P1–P4: **~4–6 weeks** for one experienced Android engineer; with
AI agents per prompts, expect 2–3× faster on code generation with human review.

## 6. Feature parity matrix (acceptance checklist)

| ID | Feature | Web evidence | Android acceptance |
|---|---|---|---|
| F1 | Guest bootstrap | POST /api/me with persisted id; retry + error screen | Fresh install creates guest, id persists across restarts; server down shows retry UI |
| F2 | Registration/login/logout | auth dialog, /api/auth/* | Validation + errors match; session persists; logout yields new guest |
| F3 | Profile edit + password | profile dialog, PATCH /api/me | Fields save; wrong current password error; language switch applies + RTL |
| F4 | Home feed + categories + featured | home-view | Location-aware latest paging (20/page), featured carousel (≤8), 16 tiles navigate to search |
| F5 | Search & filters | search-view, GET /api/listings | q, category, conditions, min/max, sort, location/country, chips, paging 24, empty state |
| F6 | Listing detail | listing-detail | Gallery/lightbox, all chips/fields, adId last-8 uppercase, similar ≤6, view count +1 once |
| F7 | Favorites | toggle + favorites view | Optimistic heart, favorites grid, removal reflected, per-user isolation |
| F8 | My ads | my-ads-view | status all (active+sold), mark sold/activate, edit, soft delete with confirm |
| F9 | Start chat | detail → POST /api/conversations | Own ad blocked; existing thread reused; opens thread |
| F10 | Create ad | post-ad-view | Validation, 6 images compressed, price 0 for free/swap, appears in feed/my ads |
| F11 | Edit ad | post view edit mode + PATCH | Prefill once, all fields update, category change works |
| F12 | AI price | /api/ai/price + suggest button | Enabled only with title≥3 + category; fills price; shows min–max + source; error toast |
| F13 | Chats inbox/thread | chats-view, chat-thread | Poll 20 s, unread counts + bottom badge, read on open, timestamps HH:mm, auto-scroll, typing (if WS) |
| F14 | Demo seller auto-reply | postMessage | Reply appears after send; waiting indicator; `reply` stored |
| F15 | Image upload path | data URLs / optional uploads | Images visible on detail after create/edit |
| F16 | Gold/SYP ticker | header popovers | 21K/24K per gram in display currency, change badge, SYP inverse rows, stale indicators, refresh |
| F17 | Currency display | displayPrice | All prices converted to SYP/USD/EUR; free/swap labels |
| F18 | Languages & RTL | de/ar + en fallback | All 336 keys localized; Arabic full mirror; persisted |
| F19 | Location model | picker, setLocation | Worldwide / whole country / city; active countries only; follows profile until touched |
| F20 | Theme | light default + dark toggle | Persisted theme; both themes match tokens |
| F21 | Share/deep link | Share copies URL | Android share sheet; `listing/{id}` opens detail |
| F22 | Sold/deleted visibility | status filters, 404 deleted | Sold badge + disabled chat; deleted hidden from feed/favorites/detail |
| F23 | Offline/caching | SW offline only | Cached feeds/favorites/chats render offline; mutations show clear error |
| F24 | Security hardening | (gap) | Token-derived identity enforced by backend; all calls over HTTPS; token encrypted at rest |

## 7. Test strategy

- **Unit tests:** formatters (currency conversion & formatting incl. SYP; timeAgo; placeLabel),
  category helpers (descendant filter, slugs), image compression sizing, ViewModels
  (Turbine + MockK), repositories (MockWebServer + in-memory Room).
- **Contract tests:** one test per endpoint asserting serialized fields against sample JSON from
  `03-api-contracts.md`; run against a live backend smoke suite (login, create listing, favorite,
  conversation+message, price, gold).
- **UI tests:** Compose test rules on key flows (search filter apply, post ad validation, toggle
  favorite, send message, language switch RTL); screenshot tests for light/dark, de/ar, compact/
  expanded on core screens (Roborazzi/Paparazzi).
- **Manual matrix:** devices (phone small, phone large, tablet/foldable), Android 7/10/13/16,
  network throttling/offline, slow API, expired token, RTL system locale.
- **Definition of Done per prompt:** code compiles, ktlint/detekt/lint clean, tests pass, parity
  IDs touched are checked, no hardcoded user-facing strings, previews added for new composables.

## 8. Cut-over from TWA

The existing TWA (`android-twa/`, `com.sellbye.app`) can be replaced by the native app with the
same `applicationId` only if signed with the **same upload key** (keystore `android.keystore`),
otherwise publish as a new app or use Play App Signing key reset. Recommended: keep
`com.sellbye.app`, reuse the existing keystore only after rotating its password and verifying
ownership; bump `versionCode` > current TWA build. Remove `XTransformPort` reliance from web
deployment when WS moves to its own URL; keep web app live as secondary client.

## 9. Effort & risk summary

| Area | Effort | Main risk | Mitigation |
|---|---|---|---|
| Foundation/shell | 3–4 d | RTL + fonts + oklch→sRGB fidelity | Screenshot compare early |
| Data/network | 3 d | Image payload size, auth migration | Upload endpoint + Bearer tokens |
| Feed/search/detail | 7–8 d | Paging + cache consistency | Paging 3 RemoteMediator tests |
| Post ad/images | 3 d | Large base64 payloads, OOM | Downscale + upload pipeline, memory-safe decode |
| Chats/realtime | 4 d | WS deployment / gateway trick | Polling-first; WS optional |
| Ticker | 1–2 d | Background refresh limits | In-app refresh + WorkManager 15-min |
| QA/release | 3 d | Play policy, signing | Start data-safety/privacy early |
