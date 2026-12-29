# 07 — Integration Considerations

Risks, platform constraints and engineering rules for moving Sellbye from a Next.js web/PWA/TWA
stack to a native Android client with a shared server. Each item states the challenge, the
concrete rule for the Android conversion, and where it is handled (prompt/phase references from
`05-conversion-strategy.md` and `06-ai-prompts.md`).

## 1. Platform limitations & how to handle them

### 1.1 Server cannot run on-device
A multi-user marketplace needs a shared backend. The Next.js Route Handlers, Prisma + SQLite,
LLM credentials (`z-ai-web-dev-sdk`), gold/FX aggregation and Socket.IO mini-service stay on a
server (Option A). The Android app is a thin, offline-cached client. Option B (Ktor rebuild) is
documented in file 05 §2 but is not required for parity.
**Rule:** no business-critical secret or provider URL (goldprice.org, gold-api.com, Binance,
Yahoo, frankfurter, LLM endpoint) ever ships in the APK.

### 1.2 Session cookie → Bearer token
The web session is an httpOnly cookie, which a native HTTP client does not handle naturally
(especially cross-origin/dev setups). Also, web endpoints currently trust client-supplied
`userId`/`viewerId`/`senderId`.
**Rules:**
- Backend returns `{user, token}` on register/login/`POST /api/me`; every endpoint accepts
  `Authorization: Bearer <token>`; identity is derived from the token.
- Android stores the token encrypted (Keystore-backed AES-GCM/EncryptedSharedPreferences) and
  attaches it with an OkHttp interceptor. Never put tokens in URLs or logs.
- Guest identity = `POST /api/me {}` → persist `guestId` and token in DataStore. If the backend
  is the unhardened legacy one, persist `guestId` and send `id` in `POST /api/me {id}` (idempotent).
- Transition period: interceptor may also pass legacy ids when no token exists (P3, P12a).
- Logout must clear the local token immediately even if the server call fails.

### 1.3 Images: base64 data URLs are not viable long-term
Web stores resized images (`max edge 1000px`, JPEG q=0.75) as data URLs inside `Listing.images`
(SQLite JSON), up to 6 images, each up to 4 MB of characters. On Android, equivalent JSON payloads
would exceed default limits, blow memory/bandwidth and make list rendering slow.
**Rules:**
- Phase 1 of Android: keep parity — compress on-device (Photo Picker → downscale 1000 px, EXIF
  orientation, JPEG 75 %) and send data URLs only when the upload endpoint is not deployed.
- Target: `POST /api/uploads` (multipart, ≤ 6 files, ≤ 5 MB each, jpeg/png/webp magic-byte check)
  returns hosted URLs; listings store URLs; Coil loads/caches them. Validate scheme/host on the
  server; strip EXIF (privacy: GPS).
- Never decode full-resolution bitmaps on the main thread; use `inSampleSize`/`ImageDecoder`
  with target size and clean temp files.
- Seed images come from `z-cdn.chatglm.cn`; migrate them to owned storage for reliability and
  Play Store screenshot consistency.

### 1.4 Realtime chat & the `XTransformPort` gateway
The web client connects with `io("/?XTransformPort=3003")` — a hosting-sandbox gateway trick to
reach port 3003 on the same origin. Native clients cannot rely on this pattern.
**Rules:**
- Ship **polling-first**: inbox refreshes every 20 s (same as web), thread refreshes on open and
  after send; demo-seller reply is returned synchronously by `POST .../messages` so the key
  experience works with zero WebSocket.
- Add a dedicated, documented WS URL (`WS_BASE_URL` BuildConfig, e.g. `wss://api.sellbye.app`)
  for Socket.IO (`io.socket:socket.io-client`) as an enhancement; keep `NoopRealtime` as default
  until the endpoint is verified in production.
- Socket payload shapes: `message {conversationId, message}`, `conversations-updated
  {conversationId}`, `typing {room,userId,name}`, `typing-stop {room,userId}`. Rooms `conv:{id}`,
  `user:{id}`.
- For background delivery, add FCM (P12a #4, P10); notifications need Android 13+
  `POST_NOTIFICATIONS` runtime permission and a channel ("Messages"). Deep link notification tap
  to the conversation. Do not poll in background to emulate push.

### 1.5 Gold/SYP ticker vs Android background limits
Web polls `/api/gold-price` every 60 s while open (TanStack Query). Android Doze/App Standby
blocks 60 s background polling.
**Rules:**
- Refresh every 60 s only while the app is in the foreground (lifecycle-aware flow), with a
  55 s client cache; show cached values immediately at launch (Room/DataStore) marked stale until
  refreshed.
- `WorkManager` periodic work minimum interval is 15 minutes; use it only for cache warm-up
  (`TickerRefreshWorker`), not for live UI.
- Handle all fallback states: `stale`, `sypStale`, missing `changePct24h`/`referenceClose` →
  hide change badge, show "stale/offline" label; never crash on partial JSON (defaults on DTOs).
- Conversion math must use the DTO's live `rates.EUR/GBP` and `sypPerUsd` for the ticker, while
  listing prices use the static EUR-based table from `currency.ts` (parity with web). Document
  this difference in UI copy/README; do not mix the two rate sources.

### 1.6 AI features stay server-side
Price suggestion and demo-seller auto-replies call the LLM in the server (`/api/ai/price`,
`postMessage`). The app only calls REST. Message sending to a demo seller is synchronous and can
take several seconds (LLM + fallback) — set OkHttp read timeout ≥ 30 s, show a waiting/typing
state, disable duplicate sends during flight, restore input on error. ZAI/LLM failure falls back
to heuristics/templates server-side; the client must treat `reply: null` gracefully.

### 1.7 Web-only UI patterns
- URL-less Zustand view switching → Navigation Compose with real routes + deep links
  (`listing/{id}`, optional `chats/{conversationId}`). Keep back behavior equivalent to the web
  history stack (max 20) using the NavController back stack.
- `localStorage["sellbye-prefs"]`, `theme`, `next-themes` → DataStore Preferences;
  `document.dir` → per-app locale + `LayoutDirection.Rtl` (Android 13+ per-app language via
  `LocaleManager`, older via `AppCompatDelegate.setApplicationLocales`).
- `<img>` + `<canvas>` resize → Coil + Bitmap compression (P8).
- `navigator.clipboard`/`location.href` share → Android share sheet + deep link URL; copy via
  `ClipboardManager`.
- `window.scrollTo(0)` on navigate → `NavHost` default scroll restoration per destination.
- Service worker (`offline.html`) → Room cache + connectivity banner; no SW on Android.
- Hero hover/parallax/scroll-reveal are desktop niceties; on touch use tasteful static
  equivalents (fade-in on first composition) and avoid jank.
- Footer has desktop layout; on compact stack it (or put "About" links in profile menu) while
  keeping all links/strings accessible.
- PWA/TWA artifacts (`android-twa/`, `public/manifest.ts`, `sw.js`, prebuilt APKs) are legacy
  once the native app ships. Avoid shipping two apps with different signing keys under the same
  package name (see file 05 §8).

### 1.8 Locale, RTL and text specifics
- Active UI languages only `ar` and `de`; fallback dictionary `en`. Device locale may be anything
  → language selection precedence: saved pref → profile language → browser/device
  (`ar`/`de` match else `de`). Copy rule into Android's initial prefs detection.
- Arabic flips the full layout: use `start`/`end` (never left/right); test icons with direction
  (back arrow, chevrons, send icon, heart alignment, carousel direction). Numbers/currencies stay
  Western digits (parity: prices use `Intl en-US` and SYP uses Latin digits + `ل.س`).
- Arabic typography: Noto Kufi Arabic; line heights need extra room for diacritics — verify no
  clipping in badges/chips/buttons at font scale 200 %.
- Relative time (`timeAgo`) uses date-fns de/ar; a native formatter may differ slightly in
  pluralization ("vor 2 Tagen" vs "vor 2 Tag"). Accept approximate parity and cover with tests;
  do not ship English fallback strings inside Arabic UI.
- Country/city pickers: search must match English AND localized names; only Syria and Germany are
  active; listings from other countries still render (feed country/city labels from
  `place-names` fallback to raw name if unknown).

### 1.9 Android version & hardware matrix
minSdk 24 (Android 7) → targetSdk 36 (Android 16). Use core library desugaring for `java.time`.
Per-app locale APIs: `LocaleManager` (API 33+) with AppCompat fallback. Photo Picker:
`PickVisualMedia` (backported via Google Play services on older devices; fallback to
`ACTION_OPEN_DOCUMENT` with runtime storage-free access — no broad storage permissions needed).
Notification permission runtime request on API 33+. Predictive back (API 34+): configure
`android:enableOnBackInvokedCallback="true"` and ensure bottom sheets/lightbox handle back.

## 2. Performance optimization

| Area | Risk | Rule / technique |
|---|---|---|
| Cold start | Hilt + Compose + bootstrap network | Core SplashScreen, lazy repositories, baseline profile + startup profile; no synchronous disk on main; prefs read on IO; target < 1.5 s mid-range device |
| Feeds | Large images + recomposition | Paging 3 + Room RemoteMediator (pageSize 20/24), stable keys, `@Immutable` models, Coil crossfade + memory/disk cache, fixed image size, avoid nested scroll measurements |
| Search typing | Request spam | 120 ms debounce + latest-wins cancellation (Flow `flatMapLatest`) |
| Images | OOM on 12–48 MP photos | Downscale to 1000 px with `inSampleSize`, EXIF rotate, delete temp files; upload 6 × ~150 KB compressed |
| JSON | Base64 payloads/unknown fields | `ignoreUnknownKeys`, streaming for uploads via multipart; keep page sizes modest |
| Chat | Polling overlap, autoscroll jank | Cancel previous poll on unsubscribe; diff list via keys (message id); `LazyColumn` autoscroll only when near bottom; polling paused when app backgrounded |
| Ticker | Battery/data drain | Foreground-only 60 s refresh shared by both pills (single app-scoped VM); 15-min WorkManager warm-up; backoff on errors |
| Realtime | Reconnect storms | Socket.IO reconnection settings (20 attempts, 1.5 s delay, 8 s timeout), `SharedFlow` event bus; no socket connection if WS URL blank |
| App size | Icons/fonts | Use Material Icons Extended only if needed (large ~several MB) or subset vector drawables; include only Latin + Arabic fonts; R8 resource shrinking; per-ABI App Bundle |
| Battery/network | Excess requests | Honor location filters in query keys; cache categories 60 s, ticker 55 s, conversations 20 s; pull-to-refresh only user-triggered |
| Compose | Unstable lambdas | Method references/lambda memoization, `derivedStateOf` for chips, avoid recomposing whole screen on text field input (hoist state) |
| Baseline | Jank | Generate Baseline Profile + `Macrobenchmark` for startup/home/detail; compare releases |

## 3. Security considerations

### 3.1 Current web weaknesses that must NOT be copied
1. **Client-supplied identity (IDOR):** `userId` in bodies/queries, `viewerId`, `senderId` on
   chat endpoints; any caller could read others' conversations/chats or modify any listing by
   guessing ids. Android + backend hardening (P12a) must derive identity from Bearer token and
   reject mismatches/foreign resources (403/404). Write IDOR tests (two users A/B: B cannot PATCH/
   DELETE A's listing, read A's conversations, send as A, read A's favorites).
2. **Weak cookie flags / default secret:** `secure:false`, fallback `AUTH_SECRET`. Enforce HTTPS,
   require env secret in production, rotate JWT/HMAC secret, `SameSite=Lax`, `Secure` in prod.
3. **No rate limits / brute-force protection** on login, register, messages, AI, uploads → add
   token buckets (per IP + user), generic auth errors, optional lockout/backoff.
4. **Base64 image storage** can be abused for oversized payloads/DB bloat → upload limits, mime
   sniffing, size caps, no SVG/HTML uploads, randomized filenames, served with `Content-Type`
   and `X-Content-Type-Options: nosniff`; strip EXIF.
5. **Keystore & secrets hygiene:** `android-twa/README.md` references keystore password and
   prebuilt APKs/AABs live in the repo. Treat the old keystore as compromised if committed:
   generate a new release keystore stored outside the repo/CI secret store; use Play App Signing;
   if continuing with same package, use Play key reset or publish new app id; do not commit
   `google-services.json` secrets beyond the required client config; never ship `AUTH_SECRET`,
   LLM keys, or provider credentials in the app.
6. **XSS/SSR risks disappear** with native UI, but WebView-backed components (auth flows if any,
   legal pages) must disable file access, JS bridges and enforce HTTPS allowlist. Prefer
   `CustomTabs` for external links.

### 3.2 Android-specific security rules
- **Transport:** `usesCleartextTraffic=false`; `network_security_config.xml` allowing cleartext
  only for debug builds (e.g., `10.0.2.2`/LAN dev IPs) and pinning optional for production (pin
  leaf/CA with backup pin only if you can operate rotation; otherwise rely on TLS + Play
  updates). No HTTP endpoints in production builds.
- **Token storage:** encrypted at rest via Android Keystore (Tink AES-GCM or
  EncryptedSharedPreferences `MasterKeys`); exclude from Auto Backup (`dataExtractionRules` /
  `backup_rules.xml`) so tokens/guest ids aren't restored across devices insecurely.
- **Logging:** release builds: no HTTP body logging (OkHttp logging interceptor debug-only, redact
  `Authorization`), no user messages, no tokens; disable `android:debuggable`, `allowBackup`
  configured, no exported activities except launcher/deep links.
- **Input validation:** mirror web Zod rules client-side for UX, but treat server as authority;
  encode/escape content rendered; avoid building URLs from unvalidated deep-link parameters.
- **Intents/deep links:** validate host/path for App Links (`autoVerify=true`, `assetlinks.json`
  served at `https://<host>/.well-known/assetlinks.json` with SHA-256 signing cert — note the
  existing TWA README lists this as missing); sanitize `listingId`/`conversationId` formats.
- **LLM/AI abuse:** server-side rate limits and prompt size caps; never expose provider keys;
  AI replies are plain text rendered as text (no HTML/Markdown execution).
- **Privacy / data protection (GDPR/Play Data Safety):** data collected: name, email (optional),
  password hash, city/country, approximate chosen location (user-selected, not GPS — do NOT
  request location permission), messages, ads, photos (uploaded), device FCM token, crash logs if
  added. Declare in Play Data Safety, provide privacy policy URL and account/data deletion path
  (logout is not deletion; add server endpoint for account deletion or document support contact).
  No analytics SDKs by default; if adding Firebase Crashlytics/Analytics update disclosure.
- **Permissions minimization:** expected permissions only: INTERNET, ACCESS_NETWORK_STATE,
  POST_NOTIFICATIONS (13+), maybe CAMERA only if in-app capture is added later (not required for
  parity — Photo Picker covers it). No location, contacts, storage, phone state.
- **Dependencies:** keep AndroidX/Compose/OkHttp/Coil current; avoid unmaintained libs (the
  legacy `security-crypto` is deprecated — prefer Tink/Keystore wrapper or DataStore + Tink);
  Gradle dependency verification/lock optional; CI runs dependency scanning (Dependabot/OWASP).

## 4. Data & API compatibility

- **Contract stability:** keep `03-api-contracts.md` as canonical; backend changes are additive.
  Use contract tests (P13 smoke script) in CI against a staging backend.
- **Existing users:** registered email/password accounts created on web work unchanged on Android
  (same `/api/auth/login`); sessions are per-client, so logging in on Android creates a separate
  token/cookie — no data migration needed. Guest identities exist only as long as their id/token
  is stored on the device; communicate that registering keeps ads/chats across devices.
- **Error codes to localize** (from backend): `email_in_use`, `invalid`, `not_authenticated`,
  `unknown_user`, `wrong_password`, `invalid_payload`, `server_error`, plus business messages
  (`"This is your own ad"`, `"Not your listing"`, `"Not a participant"`, `"Listing not found"`).
  Map status/code first, fall back to localized generic message; never show raw English backend
  strings in `ar`/`de` UI.
- **Currency mismatch awareness:** listing conversion uses static table (EUR 1 / USD 1.09 /
  GBP 0.85 / SYP 133) while ticker uses live FX; label ticker as live market data and prices as
  indicative conversion. Fixing both to one live source is a product decision—document if changed.
- **Category filter deviation:** web filters node + direct children only (depth-3 missed for
  depth-1 selection); Android uses descendant-aware filter (P2/P5/P6). Backend must be updated
  (P12a) or the app sends expanded category slugs matching web semantics until it is. Until the
  backend change, the repository expands the selected node to all descendant slugs client-side and
  computes the query accordingly (server accepts comma list? — current contract accepts one
  `category` value; therefore keep web semantics until P12a lands, then switch feature flag).
  **Important:** this is the one intentional behavioral improvement; list it in the parity report.
- **Soft delete semantics:** `deleted` listings must never appear in feed/favorites/detail;
  server enforces; client caches must drop them after mutations/refresh.
- **Time zones:** server timestamps are UTC ISO strings; render relative/time locally; chat
  timestamps `HH:mm` local device time.

## 5. Release, environments & Play Store

### 5.1 Environments
- `debug` (emulator: `http://10.0.2.2:3000`, cleartext allowed via debug network config),
  `staging` and `release` (HTTPS only, different applicationId suffix for staging e.g.
  `com.sellbye.app.staging` or flavor dimension). Base URL/WS URL via Gradle properties/BuildConfig;
  never hardcoded hosts in source.
- CI: build debug + unit tests + lint on PR; signed release AAB on tags; smoke script against
  staging; release notes per phase.

### 5.2 Play Store checklist
- App name "Sellbye — Buy & Sell Worldwide", short/full description in de/ar (match web
  positioning), category Shopping, content rating, target audience, ads declaration (none),
  Data Safety form (see §3.2), privacy policy URL, account deletion URL/instructions.
- Assets: 512×512 icon (use new navy/amber mark), 1024×500 feature graphic, phone + tablet
  screenshots per locale (de, ar) — capture from real app, not TWA.
- Signing: new release keystore (Play App Signing), `versionCode` monotonic, `versionName` semver.
- App Links: `assetlinks.json` on the API/web domain if deep links are enabled (fixes existing TWA
  gap); verify with `adb shell pm verify-app-links`.
- Pre-launch report (Firebase Test Lab) + internal testing track with real devices, then staged
  rollout (10 % → 50 % → 100 %).
- Keep the web app available; if keeping the TWA, ensure it doesn't share the package name of
  the native app (conflict). Recommended: publish native under `com.sellbye.app` once keystore
  continuity is resolved, otherwise `com.sellbye.app2`/new brand id and retire TWA.

### 5.3 Backend hosting for Android
- Needs a stable HTTPS domain (the current Cloudflare Quick Tunnel is ephemeral and unsuitable
  for Android release). Deploy the hardened Next.js backend (or Ktor) to a persistent host
  (VPS/Fly/Render/Railway/Cloud Run), with Postgres + object storage (S3/R2) + CDN, real
  `AUTH_SECRET`, TLS, backups, uptime monitoring. WebSocket gateway must expose a stable
  `wss://` URL if realtime is enabled.
- CORS does not apply to native OkHttp, but keep CORS for the web client; Socket.IO CORS `*`
  should be tightened to known origins + Android (native socket sends no Origin by default; allow
  missing origin).

## 6. Risk register

| # | Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|---|
| R1 | Backend hardening delayed → IDOR/auth issues ship in app | Medium | High | Treat P12a as blocker for production, not just beta; run IDOR tests |
| R2 | `XTransformPort` WS not portable | High | Medium | Polling-first architecture; WS optional behind flag |
| R3 | Image base64 payload limits/timeouts | Medium | High | Upload endpoint + compression; size caps; fallback to data URLs only in dev |
| R4 | AI/LLM latency or outage on send/price | Medium | Medium | Server fallbacks already exist; client waiting states, timeouts, retry; no crash on `reply:null` |
| R5 | Seed image host instability (`z-cdn.chatglm.cn`) | Medium | Medium | Mirror seed images to owned storage before release |
| R6 | RTL/Arabic layout regressions | High | Medium | RTL screenshot tests, `start/end` discipline, Arabic font metrics checks |
| R7 | Play rejection (data safety/privacy/keystore) | Low | High | Prepare policy docs early; new keystore; minimal permissions; privacy policy |
| R8 | Background ticker expectation mismatch (60 s) | Medium | Low | Foreground-only 60 s refresh; communicate; WorkManager 15 min warm-up |
| R9 | TWA/native package & signing conflict | Medium | High | Decide package id/signing before Play upload (file 05 §8) |
| R10 | Contract drift between web, Android, backend | Medium | Medium | Contract tests + smoke script in CI; `03-api-contracts.md` as source of truth |
| R11 | Offline cache stale data confusion | Medium | Low | Stale labels/offline banner, refresh on foreground, pull-to-refresh |
| R12 | AI-generated code diverges from parity | Medium | Medium | Prompt P0 conventions + P13 parity report with evidence required |
| R13 | Old TWA keystore credentials exposed in repo/README | High | High | Rotate keys immediately; new keystore in CI secrets; Play key reset if same app id |
| R14 | Currency inconsistency (static listing rates vs live ticker) | Medium | Low | Product decision; document; keep parity until unified |
| R15 | Unread badge/polling battery complaints | Low | Low | 20 s polling only while chats/app visible; FCM for background |

## 7. Open decisions to confirm with the product owner before Phase 5+

1. **Package id / signing:** reuse `com.sellbye.app` with Play key reset and new keystore, or
   publish under a new id? (Affects TWA replacement; see §5.2.)
2. **Image hosting:** where should uploads live (local disk on VPS vs S3/R2)? Affects P12a #2 and
   Coil URL allowlist.
3. **Persistent hosting:** final domain + backend host + Postgres vs SQLite for the Android
   release (Quick Tunnel must be replaced).
4. **Realtime:** invest in dedicated Socket.IO URL or ship polling-only for v1?
5. **Category filter/count improvement:** adopt descendant-aware filtering + rolled-up counts
   (improves UX, deviates from web parity) or keep web semantics for v1?
6. **Currency rates unification:** keep static listing conversion table (parity) or switch to
   live FX rates from `/api/gold-price`?
7. **Accounts deletion & privacy:** required endpoints/policy text for Play Data Safety.
