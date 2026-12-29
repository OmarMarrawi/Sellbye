# 06 — AI Prompt Pack (for AI Programmers)

Copy-paste prompts to generate the Android app module by module. Every prompt is self-contained
but assumes the **Master Context Prompt (P0)** is included at the top of the conversation and the
referenced documentation files are attached as context.

## How to use

1. Start a fresh conversation per prompt (or one long session per phase). Attach:
   - P0 (always),
   - the prompt (P1…P13),
   - the files it lists under **Attach**.
2. Use a coding agent that can write files in the Android project and run Gradle.
3. After each prompt, verify the **Acceptance criteria** yourself; if anything fails, reply with
   the failing criteria only (do not ask for a rewrite of working parts).
4. Do not let the agent invent backend behavior: contracts are in `03-api-contracts.md`.
5. Generated code must compile (`./gradlew assembleDebug`) and pass `./gradlew test lint`.

---

## P0 — Master Context Prompt (always include)

```text
ROLE
You are a senior Android engineer (Kotlin, Jetpack Compose, Material 3, Hilt, Kotlin
Coroutines/Flow). You write production-quality, idiomatic, testable code and follow existing
project conventions strictly.

PROJECT BRIEF
We are converting "Sellbye", a global classifieds marketplace (currently Next.js 16 + React 19 +
Prisma/SQLite), into a native Android app in a new folder `android-native/` (package
`com.sellbye.app`). The backend (existing Next.js REST API) is being hardened separately; the
Android app consumes the REST contracts documented in `docs/android-native/03-api-contracts.md`.
Feature parity with the web app is required. UI languages: German (default, LTR) and Arabic (RTL);
English is only a fallback string set. Display currencies: SYP, USD, EUR. Marketplaces enabled
for posting/location selection: Syria and Germany, but listings exist worldwide.

TARGET STACK (non-negotiable)
- Kotlin 2.x, Jetpack Compose + Material 3, minSdk 24, compileSdk/targetSdk 36, Java 17.
- MVVM + unidirectional data flow: ViewModel exposes StateFlow<UiState>; composables stateless.
- Hilt for DI; Navigation Compose (type-safe routes); Retrofit + OkHttp + kotlinx.serialization;
  Room for local cache; DataStore Preferences (+ encrypted token storage); Paging 3 for listings;
  Coil 3 for images; WorkManager only where specified; version catalog `libs.versions.toml`.
- Multi-module layout: :app, :core:designsystem, :core:common, :core:model, :core:network,
  :core:database, :core:datastore, :core:i18n, :core:data, and :feature:{home,search,detail,
  postad,chats,favorites,myads,account,ticker,location}.
- No dynamic color. No Hilt in feature previews. No XML layouts (Compose only; XML only for
  manifest/resources/fonts/vectors).

CONVENTIONS
- Base URL and WebSocket URL come from BuildConfig fields (e.g. `API_BASE_URL`,
  `defaultConfig`/`buildTypes`/gradle property); never hardcode hosts in code.
- User-facing text: only string resources (de default in `values/strings.xml`, Arabic in
  `values-ar/strings.xml`, optional English fallback in `values-en/`). Never hardcode German or
  Arabic literals in Kotlin. Use the keys from the web i18n files (attached JSON exports);
  placeholders use `%1$s` / `%1$d`.
- Dates from API are ISO-8601 UTC strings; parse with kotlinx-datetime / java.time (core library
  desugaring enabled for API 24+).
- DTO field names match the JSON wire format exactly (see 03-api-contracts.md §12); use
  `Json { ignoreUnknownKeys = true; coerceInputValues = true }`.
- Error model: `ApiException(status, messageCode, rawMessage)` from error body `{"error": "..."}`;
  repositories return `AppResult<T>` (Success/Error) or throw domain `AppError`. ViewModels map
  errors to localized messages.
- Identity: after backend hardening every request sends `Authorization: Bearer <token>` via an
  OkHttp interceptor. Guest flow: POST /api/me returns {user, token}; store token + guest user id.
  While backend hardening is not yet deployed, the interceptor also attaches legacy ids
  (userId/viewerId/query params) as specified per endpoint in 03-api-contracts.md.
- All nullable/list fields in DTOs must have defaults so partial JSON never crashes.
- RTL: use start/end padding & alignment everywhere; never left/right; test Arabic locale.
- Coroutines: Dispatchers.IO injected via qualifiers; Flow `stateIn` with WhileSubscribed(5s).
- Offline reads: Room is the display source; network refreshes write Room; errors surface as
  banner/snackbar without wiping cached data.
- Code quality: ktlint + detekt clean, no warnings-as-errors surprises, small focused files,
  KDoc only where WHY is non-obvious, no TODO stubs in delivered code.
- Never embed secrets, LLM keys, provider URLs for gold/FX (aggregation is server-side), or
  passwords in the app.

OUTPUT RULES
- Return a concise summary (files created/changed, commands run, test results, open points) and
  the actual file contents written to disk. Do not reprint unchanged files.
- If a requirement is ambiguous, choose the option that matches the web app behavior in the
  attached docs and state the decision in one line.

DEFINITION OF DONE
`./gradlew assembleDebug test lint` succeeds; unit tests for non-trivial logic exist; every
Acceptance Criterion of the specific prompt is satisfied; parity matrix IDs listed in the prompt
are implemented; no hardcoded user-facing strings.
```

---

## P1 — Project scaffold, design system, i18n foundation

```text
TASK
Create the Android project skeleton and the shared foundation modules:
:app, :core:designsystem, :core:common, :core:i18n, :core:model.

INPUTS / ATTACH
- docs/android-native/04-ui-ux-design-spec.md (§1, §3, §4)
- docs/android-native/05-conversion-strategy.md (§3, §4 rows for design system)
- Exported assets: strings-de.json, strings-ar.json, strings-en.json (336 keys each), font files
  (Geist, Geist Mono, Noto Kufi Arabic), brand/logo reference.

OUTPUTS
1. Gradle: settings.gradle.kts with all modules from P0, root build.gradle.kts, libs.versions.toml,
   gradle.properties (AndroidX, KSP, non-transitive R), Compose compiler plugin (Kotlin 2.x).
2. :core:designsystem
   - Color.kt: light/dark ColorScheme from 04 §1.1 tokens (convert oklch to ARGB, document hex
     reference values). Dynamic color disabled.
   - Type.kt: Material3 Typography using Geist; Arabic font family switch when locale is ar.
   - Shape.kt (radius 14dp base, xl 18, 2xl 24, 3xl 32), Dimens, Motion (easing/durations).
   - Components: SellbyeButton (primary/secondary/highlight/destructive, loading state),
     SellbyeCard, PriceText, StatusBadge (Available/Sold/TopAd), AvatarInitials (deterministic
     color from name), EmptyState, ErrorState (with retry), SkeletonBox + shimmer modifier,
     BrandLogo + BrandMark (vector), SectionHeader, FilterChipRow, AppSnackbarHost helper.
   - Icon mapping `CategoryIcons`: category icon key -> Material Icons Extended (map the web list:
     Smartphone, Laptop, Car, Bike, Armchair, Flower2, Shirt, Guitar, Baby, Dumbbell, PawPrint,
     Gift, Folder, Tag, Sprout, Apple, Wrench, Building2, GraduationCap, Hammer, Tablet,
     UtensilsCrossed; fallback ImageIcon).
   - @Preview for each component in light/dark and LTR/RTL.
3. :core:i18n
   - Convert strings-*.json into res/values/strings.xml (German default) and res/values-ar/.
     Escape apostrophes/percent signs; convert `{name}` -> `%1$s`. Provide a small script
     `tools/i18n_to_xml.mjs` (node) checked into the repo to regenerate XML from JSON so the
     336 keys stay in sync.
   - AppLocaleManager: get/set app language (de default) persisted in DataStore; applies
     AppCompatDelegate.setApplicationLocales / LocaleManager; exposes Flow<AppLanguage>.
   - Composable helper `appString(key)` or typed `AppStrings` object with named properties mapped
     to R.string.* for compile-time safety (generated by the script). Category/condition/priceType
     label helpers.
4. :core:common
   - `CurrencyFormatter` reproducing web `currency.ts`: EUR-based rates {EUR:1, USD:1.09,
     GBP:0.85, SYP:133}, selectable [SYP, USD, EUR], symbols {€,$,£,ل.س}, convert(), format()
     (SYP whole number + ل.س; others en-US currency style, 0 decimals if integral else 2),
     displayPrice(price, priceType, fromCurrency, toCurrency, strings) handling free/swap labels.
   - `TimeAgoFormatter` (de/ar; documented approximation acceptable), `formatDateTime`,
     `ChatTime HH:mm`, `formatViews` (k suffix), `initials`, `avatarColorIndex`.
   - `AppResult`, `AppError` sealed types.
5. :app: MainActivity (edge-to-edge, splash screen), SellbyeTheme wrapper, placeholder NavHost
   with 7 routes (home, search, detail/{listingId}, post?editListingId=, chats?conversationId=,
   favorites, myads) and placeholder screens. Hilt application class.
6. Unit tests for CurrencyFormatter and formatViews (cases: free, swap, same currency, SYP whole
   number, USD integral/non-integral, EUR/USD/SYP conversions).

CONSTRAINTS
- No network/database code in this prompt. No dynamic color. Keep component APIs small.
- Do not change the 336 string keys; missing translations fall back to English then German.

ACCEPTANCE CRITERIA
- App builds and runs showing a "home" placeholder with top bar (brand) and bottom bar (5 items,
  center post button).
- Switching locale to Arabic mirrors layout and uses Noto Kufi Arabic; switching back to German
  restores LTR.
- Currency unit tests pass; no hardcoded strings in :core:designsystem (titles/previews exempt).
```

---

## P2 — Data assets + Room + DataStore repositories

```text
TASK
Add offline-capable local storage and bundle the static marketplace data assets.

INPUTS / ATTACH
- docs/android-native/02-data-model-and-business-logic.md (§3.7–3.9, §1)
- docs/android-native/03-api-contracts.md (§12)
- Source TS files to export from: src/lib/category-tree.ts, src/lib/cities.ts,
  src/lib/place-names.ts, src/lib/icons.ts.

OUTPUTS
1. `tools/export-assets.ts` (Bun script run by developer, documented in README):
   generates `android-native/core/data/src/main/assets/`:
   - categories.json: all 156 nodes {slug, path, depth, names{en,de,ar}, icon} in tree order
   - countries.json: 74 countries {name, code, currency, region, cities[]} plus REGIONS order
   - place-names.json: country + city localized names for en/de/ar (other languages optional)
   - strings-*.json (also used by P1)
   Validates counts: 156 categories (16/78/62), 74 countries, 396 global cities, active countries
   Syria (62 cities, SYP) + Germany (108 cities, EUR).
2. :core:data `GeoRepository` + `CategoryRepository` (assets):
   - cities, countries, activeCountries, activeCities, findCity(city), findCountry(name),
     citiesOf(country), flagEmoji(code), placeLabel(city, country, lang)
   - category tree lookup by path/slug, flattened options parent-before-child, descendant filter
     helper (node + all descendants by path prefix — used by Android search; deviation from web
     is intentional and documented), localized category name(node, lang, fallbackDict).
3. :core:database (Room):
   - Entities: ListingEntity (all ListingDTO fields; images as JSON string; category/seller JSON or
     flat columns), FavoriteEntity, CategoryEntity?, ConversationEntity, MessageEntity,
     GoldPriceEntity, RemoteKeysEntity (paging).
   - DAOs with Flow queries; converters; database class with exportSchema=true and version 1.
   - Cache policies: delete stale on refresh (replace pages for paging), keep favorites &
     conversations & messages for offline display.
4. :core:datastore `UserPrefsRepository`:
   - DataStore Preferences fields: userId (guest/current), token, isLoggedIn, email,
     language (de default per browser detection rule: first navigator language among ar/de else de),
     currency (default USD; migrate stored EUR -> USD once, mirroring web),
     location (city|null), locationCountry (country|null), locationTouched (bool), theme (light
     default), guestUser cached DTO, lastSellBye categories cache timestamp.
   - Encrypted token storage (Tink/AES via EncryptedSharedPreferences or manual Keystore AES-GCM;
     document choice). Expose Flow + suspend setters. Clear token on logout.
5. Unit tests: asset counts, descendant filter (root "electronics" includes depth-3 children),
   placeLabel collapsing duplicates, prefs default values and EUR->USD migration.

CONSTRAINTS
- Assets are read-only generated files; keep generation script in repo.
- Do not depend on :core:network in this prompt (DTO mapping can wait for P3).

ACCEPTANCE CRITERIA
- `./gradlew test` passes including asset count checks.
- Robolectric/instrumented-free test proves Room insert/query for listings & messages works.
- Prefs repository round-trips location, currency, language, theme.
```

---

## P3 — Network layer + auth/session bootstrap

```text
TASK
Implement the complete REST client, auth/session handling, and app bootstrap flow.

INPUTS / ATTACH
- docs/android-native/03-api-contracts.md (entire)
- docs/android-native/02-data-model-and-business-logic.md (§3.1, §3.4, §3.6)
- docs/android-native/05-conversion-strategy.md (§2 Option A #1, Phase 2)

OUTPUTS
1. :core:network
   - DTOs exactly as 03 §12 (@Serializable with defaults); request bodies:
     RegisterRequest, LoginRequest, MePostRequest, MePatchRequest, CreateListingRequest,
     UpdateListingRequest, FavoriteToggleRequest, StartConversationRequest, SendMessageRequest,
     AiPriceRequest, UploadResponse, AuthResponse{user, token?}, MePostResponse{user, token?}.
   - Retrofit interfaces: AuthApi, MeApi, CategoryApi, ListingApi, FavoriteApi, ConversationApi,
     AiApi, TickerApi covering every endpoint in 03 §1–10.
   - OkHttp: AuthInterceptor adds `Authorization: Bearer <token>` when present; legacy-id
     interceptor adds `userId`/`viewerId` query params or body ids when token is null (transition
     compatibility); HttpLoggingInterceptor only in debug; timeouts (connect 15s, read 30s,
     write 60s for uploads); base URL from BuildConfig.
   - `safeApiCall` mapping HTTP errors -> ApiException(status, errorCode); network errors ->
     NetworkError. JSON config ignoreUnknownKeys/coerceInputValues.
2. :core:data AuthRepository + SessionManager:
   - `bootstrap()`: apply prefs; if token -> GET /api/me validate; else if persisted guestId ->
     POST /api/me {id}; else POST /api/me {}; on {user, token} persist both; on network failure
     retry up to 3 times (1500ms * attempt) then return BootstrapError (UI shows retry screen).
   - register(name, email, password, city?, country?, language): POST register; persist token,
     set isLoggedIn, update cached user, if user.country nonblank && !locationTouched ->
     setLocation(null, user.country); apply user.language if de/ar.
   - login(email, password): same persistence rules.
   - logout(): POST /api/auth/logout (best effort), clear token/user/email/isLoggedIn, clear
     prefs.userId, then bootstrapGuest() creates a fresh demo identity.
   - newDemoIdentity(): POST /api/me {}, persist guestId+token, invalidate caches.
   - updateProfile(patch): PATCH /api/me (id in body only if guest); changePassword(current,
     new): PATCH with currentPassword/newPassword; map errors not_authenticated, unknown_user,
     wrong_password.
   - `setLanguageOnServer(language)` best-effort when logged in.
3. :app AppViewModel: StateFlow<BootstrapState> (Loading, Ready, Error(message)); applies
   locale + layout direction from prefs/user; called from MainActivity.
4. Unit tests with MockWebServer: bootstrap guest, session restore, register success +
   email_in_use, login invalid, logout flow, PATCH wrong_password; header Authorization attached.

CONSTRAINTS
- Never log tokens or passwords. Never trust client ids when token exists (backend enforces).
- Do not implement feature UI in this prompt.

ACCEPTANCE CRITERIA
- MockWebServer tests green for all AuthRepository paths.
- App launches against a reachable backend and logs a bootstrapped user id; killing/reopening
  the app keeps the same identity; backend unreachable shows retry screen after 3 attempts.
```

---

## P4 — App shell: top bar, tickers, location picker, bottom bar, navigation

```text
TASK
Build the real app shell and global chrome with full parity to the web header, bottom nav,
footer and ticker/location popovers.

INPUTS / ATTACH
- docs/android-native/04-ui-ux-design-spec.md (§1.2, §2 flow, §3.5)
- docs/android-native/02-data-model-and-business-logic.md (§3.6, §3.7)
- docs/android-native/03-api-contracts.md (§10, §11)
- Web reference: src/components/marketplace/header.tsx, bottom-nav.tsx, footer.tsx,
  gold-price-dropdown.tsx, syp-rate-dropdown.tsx, brand.tsx.

OUTPUTS
1. :feature:ticker
   - TickerRepository: GET /api/gold-price; in-memory cache 55s; refresh every 60s while app in
     foreground (lifecycle-aware flow); exposes sealed TickerState.
   - Price math: usdPerGram = usdPerOunce / 31.1034768; karat 21 (purity 0.875), 24 (0.999);
     convert USD -> display currency using rates.EUR/GBP and sypPerUsd for SYP; change badge
     (pct + absolute per gram change in display currency); stale indicator.
   - TickerViewModel shared app-scoped: gold pill text (21K per gram, compact without decimals
     below 420dp width) and dropdown state; SYP pill text ($ ⇄ ل.س + integer sypPerUsd).
   - Composables GoldTickerPill + Popover (21K/24K rows, change badge, updated timeAgo,
     refresh button, error + retry), SypTickerPill + Popover (1 USD = N ل.س; inverse rows 1 SYP ≈
     USD with 3 significant digits; 1,000 SYP; $100; stale warning; refresh). Strings from
     gold.* / syp.* keys.
2. :feature:location
   - LocationPicker pill (teal #007185 accent) + popover/bottom sheet: search field matching
     English + localized names; "Worldwide" row; regions in order middle_east, europe, asia,
     africa, americas with localized names/flags; country rows (flag, localized name, count of
     cities); expandable to "Whole country" + city grid. Only ACTIVE_COUNTRIES selectable
     (Syria, Germany). Selecting updates UserPrefsRepository: setLocation(city, country):
     resolves country via findCity(city); persists locationTouched=true.
   - Label logic: city+country -> "City, Country" localized; country only -> country name;
     none -> worldwide label.
3. :core:designsystem / :feature:account
   - SellbyeTopBar: sticky navy bar; back button on non-home destinations; BrandLogo -> home;
     right cluster: GoldTickerPill, SypTickerPill, LocationPicker, language menu (expanded),
     theme toggle (expanded), profile menu. Compact: show back, brand, gold pill, SYP pill,
     profile menu; move location, language, theme into the profile menu / second row as needed;
     document final arrangement in README.
   - Profile menu items: user name + email (or guest hint); Log in / Register or Edit profile;
     My ads, Favorites, Chats; Currency (SYP, USD, EUR radio); Language (de/ar) on compact;
     Theme (light/dark) on compact; Post ad; Log out (logged in) / New demo identity (guest).
     Logout/new identity invalidate all repository caches and reset navigation to home.
4. :app
   - SellbyeBottomBar (compact only): Home, Chats (badge = total unread from conversations
     cache/Flow, cap "9+"), center elevated amber Post button -> post route, Favorites, My ads.
     Active tint amber oklch(0.78 0.17 68). Safe-area insets.
   - SellbyeFooter composable (brand pitch, top 8 categories -> search route, benefits,
     copyright, currencies, navy CTA strip -> post).
   - NavHost wiring: views map to routes; back stack for header back; top-level routes reset
     appropriately; deep link placeholder for listing/{id}.
5. Tests: ticker price math (21K/24K, SYP conversion, change badge), location label logic,
   selected location persisted.

CONSTRAINTS
- No background polling when app is not resumed. Do not hardcode market data.
- Do not show raw exception text in tickers; use localized error + retry.

ACCEPTANCE CRITERIA
- Shell matches 04 §1.2; ticker pills show live values from dev backend and update every 60s;
  location selection filters screens (wired in later prompts); Arabic mirrors header/bottom bar;
  logout produces a new guest name visible in profile menu.
```

---

## P5 — Home + Feed

```text
TASK
Implement the Home screen and listing feed with caching and infinite paging.

INPUTS / ATTACH
- docs/android-native/04-ui-ux-design-spec.md (§2.1, §3.1)
- docs/android-native/02-data-model-and-business-logic.md (§3.2, §3.10–3.11)
- docs/android-native/03-api-contracts.md (§6 GET /api/listings, §7)
- Web reference: src/components/marketplace/views/home-view.tsx, listing-card.tsx.

OUTPUTS
1. :core:data ListingRepository:
   - `listings(filters: ListingsFilters): Flow<PagingData<Listing>>` via Pager + Room
     RemoteMediator (page/pageSize, hasMore via total/page/pageSize) with query key = filter
     hash + viewerId; refresh clears cached pages for that key; network errors keep cache.
   - filters: q, categorySlug, conditions, min, max, location, country, sort, sellerId,
     status, featured, excludeId, pageSize.
   - getListing(id): Flow<Result<DetailPayload>> (Room cache + network); increments view via
     POST /listings/{id}/view once per id per screen session (expose suspend countView(id) called
     by DetailViewModel).
   - mapListing() DTO -> domain model with localized category name (names[lang] fallback
     names.en -> dict -> slug).
2. :core:designsystem ListingCard + ListingCardSkeleton:
   - Square image (Coil AsyncImage crossfade, placeholder shimmer), scrim, badges Top ad /
     Available / Sold overlay, favorite heart top-start (optimistic toggle via FavoriteRepository,
     ripple, pop scale animation, contentDescription), price (displayPrice), title max 2 lines,
     row flag + city, timeAgo. onClick. RTL-safe (heart at top-end).
3. :feature:home HomeScreen + HomeViewModel:
   - Hero: aurora gradient background (Compose Brush/Canvas) with badge, large gradient title,
     subtitle, location line (browsingNear / browsingIn / browsingWorldwide), search form
     (input + submit -> save searchQuery in state, navigate search), stat chips (fresh ads total
     from active listing total; category count).
   - Categories grid: 16 root tiles with per-slug color styles, CategoryIcons, localized names,
     count; tap -> search route with categorySlug.
   - Featured carousel: filters {featured=true, pageSize=8, sort=newest, location/country};
     LazyRow of ListingCards; hidden if empty.
   - Latest grid: filters {pageSize=20, sort=newest, location/country}; LazyVerticalGrid 2 cols
     compact / 3 medium / 4 expanded; collectLazyPagingItems; Load more button calling
     retry/append (or auto-append near end); initial skeletons; empty state.
   - Pull-to-refresh; scroll-reveal-like subtle fade-in on first appearance (keep light).
   - Footer rendered at the end of the scroll (shared composable).
4. Tests: RemoteMediator/listing filter -> query param mapping unit tests (verify URL building
   matches 03 §6), HomeViewModel state transitions.

CONSTRAINTS
- Use stable keys in lazy lists (listing.id). Do not fetch images during tests (Coil test fake).
- Query params must match web exactly.

ACCEPTANCE CRITERIA
- Home shows seed listings for selected location, featured carousel and category tiles;
  scrolling loads further pages; changing location (Syria/Germany/Worldwide) updates both feeds;
  favorites toggle updates heart count and persists after restart; RTL layout correct.
```

---

## P6 — Search screen + CategoryTreePicker

```text
TASK
Implement full search with filters, sorting, active chips and the category tree picker.

INPUTS / ATTACH
- docs/android-native/04-ui-ux-design-spec.md (§2.2, §3.2)
- docs/android-native/02-data-model-and-business-logic.md (§3.2, §3.9)
- docs/android-native/03-api-contracts.md (§5, §6)
- Web reference: src/components/marketplace/views/search-view.tsx, category-tree-picker.tsx.

OUTPUTS
1. :core:designsystem CategoryTreePicker:
   - Takes a category tree (from CategoryRepository via GET /api/categories cached 60s, fallback
     bundled assets), selectedSlug/path, allowAll flag, onSelect(node?); shows counts.
   - Branch semantics: collapsed row tap expands; expanded branch row tap selects; chevron
     toggles expand/collapse without selecting; leaf selects; "All categories" row when allowAll.
     Indentation by depth, guide line, selected highlight, expand/collapse animation, a11y roles.
2. :feature:search SearchScreen + SearchViewModel:
   - State: query, categorySlug, conditions set, min, max, sort (newest default); debounce 120ms
     on query/category changes before building filters.
   - Initial category from route argument (once); query text from shared SearchQueryHolder
     (saved state / repository) set by Home hero.
   - Location/country filters from UserPrefsRepository.
   - Expanded layout (>= 840dp): filters sidebar (search input, CategoryTreePicker allowAll,
     condition checkboxes new/like_new/good/used, min/max numeric inputs, clear filters).
     Compact: "Filters" button opens ModalBottomSheet with same content + Apply/Reset.
   - Results header: category name or localized "results" title, query text, count + location
     suffix (city/country/worldwide).
   - Toolbar: filter button (compact), sort dropdown (newest, price_asc, price_desc, popular).
   - Active chips: query, category, location; clear (x) on each calls corresponding clear.
   - Grid 2/3/4 cols with ListingCard using paging (pageSize 24); skeleton initial; empty state
     with clear filters; error state with retry.
3. Tests: ViewModel debounce and filter mapping (assert ListingsFilters fields), chip clearing
   behavior, category picker state machine (expand/select/leaf semantics).

ACCEPTANCE CRITERIA
- Searching "iPhone" shows matching seed listings; filter combos narrow results; category tree
  selecting a depth-3 node works and returns count; clearing chips restores full list; Arabic
  layout mirrors correctly; rotation retains filters and results.
```

---

## P7 — Listing detail, gallery, lightbox, sharing

```text
TASK
Implement the listing detail screen with image gallery/lightbox, actions, seller card, safety
tips and similar ads.

INPUTS / ATTACH
- docs/android-native/04-ui-ux-design-spec.md (§2.3)
- docs/android-native/02-data-model-and-business-logic.md (§3.2–3.4)
- docs/android-native/03-api-contracts.md (§6 GET [id], POST view, §8 POST conversations)
- Web reference: src/components/marketplace/views/listing-detail.tsx.

OUTPUTS
1. :core:data: repository functions getListingDetail(id) -> {listing, similar} (cache + network),
   toggleFavorite(listingId) (optimistic state in Room + rollback on failure), startConversation
   (listingId, buyerId) -> conversationId.
2. :feature:detail DetailScreen(listingId) + DetailViewModel:
   - States Loading (skeleton mirroring layout), Error (404 -> not found state with back),
     Content.
   - On first composition per listingId call countView(id) once and refresh listing views.
   - Gallery: HorizontalPager (aspect 4:3 expanded, square-ish compact) with crossfade; Top ad
     badge; counter "n/total"; thumbnails row; tap opens Lightbox dialog (full-screen, swipe,
     arrows, close, counter, thumbnails, black backdrop).
   - Info: title, meta chips (localized condition, delivery shipping/pickup, formatted views,
     localized category), location (flag + placeLabel), description preserving line breaks,
     definition rows (condition, price type label, posted timeAgo, ad ID = last 8 chars of id
     uppercased).
   - Action panel (right column expanded >= 840dp, bottom section compact): gradient price box
     with displayPrice; price-type hint; primary button "Chat with seller" -> if own ad disabled
     with "Your ad" label; else startConversation then navigate chats with conversationId.
     Save toggle (disabled if own ad) with optimistic heart. Share button -> Android share sheet
     with listing URL (https://<configured web host>/listing/{id}) or text; copy link uses
     ClipboardManager with toast. Sold banner when status == sold and chat disabled.
   - Seller card: AvatarInitials, name, Verified badge when !isDemoSeller, "Member since <year>"
     (from seller createdAt if available, else omit safely) + city (localized), fast-reply /
     active-seller badges (strings detail.* keys).
   - Safety tips card: 4 numbered localized tips (from detail.* keys).
   - Similar ads: horizontal LazyRow of ListingCards (max 6); hidden if empty.
   - Back handling returns to previous destination.
3. Deep link: app links pattern for `/listing/{id}` opens detail (intent filter skeleton with
   placeholder host from BuildConfig).
4. Tests: DetailViewModel view-count-called-once, own-ad logic, chat start navigation event;
   currency display tests already in P1.

ACCEPTANCE CRITERIA
- Detail matches all data fields for a seeded listing; lightbox swipes in RTL too; favoriting
  updates cache and favorites tab; own listing disables chat/save; sold listing shows banner;
  share sheet opens; similar ads navigate to their detail.
```

---

## P8 — Post / Edit ad + image pipeline + AI price

```text
TASK
Implement ad creation and editing including photo picking/compression and AI price suggestion.

INPUTS / ATTACH
- docs/android-native/04-ui-ux-design-spec.md (§2.4)
- docs/android-native/02-data-model-and-business-logic.md (§3.2, §3.5, §3.11)
- docs/android-native/03-api-contracts.md (§6 POST/PATCH, §9)
- docs/android-native/05-conversion-strategy.md (§2 Option A #2 upload endpoint; §Phase 5)
- Web reference: src/components/marketplace/views/post-ad-view.tsx, src/lib/image.ts.

OUTPUTS
1. :core:common ImageCompressor: suspend compressToJpeg(uri, maxEdge=1000, quality=75) using
   ImageDecoder/BitmapFactory with inSampleSize, EXIF orientation normalization, memory-safe
   decode, output File/cache path + dimensions; delete temp files on clear/submit.
2. :core:data UploadRepository: POST /api/uploads multipart (images[]; 6 max, 5MB each) ->
   {urls}; feature flag `USE_UPLOAD_ENDPOINT` (BuildConfig). When disabled, fallback: base64
   data URL (JPEG q75) sent inside `images` array (web parity) with max 6 items. Choose pipeline
   at runtime: upload if backend supports (probe via flag), else data URLs.
3. :feature:postad PostAdScreen + PostAdViewModel (create & edit):
   - Edit mode when editListingId arg present: GET detail, prefill fields exactly once; keep
     loaded images as existing entries.
   - Photos section: PickMultipleVisualMedia(maxItems = 6 - existing); compress each; previews
     grid with first "Cover" badge and remove button; limit to 6; errors toast.
   - Title (max 100 + counter), Description (max 5000, multiline), CategoryTreePicker (no All),
     Condition dropdown, Price type dropdown (fixed/negotiable/free/swap); price + currency
     hidden and forced 0 for free/swap; Currency dropdown SYP/USD/EUR; Price input numeric;
     AI price button enabled when title.trim().length >= 3 && category != null: calls
     POST /api/ai/price {title, categorySlug (node.path or slug), categoryName (localized),
     condition, currency, description}; on success sets price = suggested and shows hint
     (min–max + source AI/heuristic) using postad.* strings; loading spinner; error snackbar.
   - Delivery toggle.
   - Location: Country dropdown (ACTIVE_COUNTRIES localized) + City text field with suggestions
     (chips or dropdown of citiesOf(country)) allowing free text; choosing known city updates
     country + currency to that country's currency; changing country clears city if not in new
     country and sets currency from country (if cities exist).
   - Validation on submit (snackbar with localized messages): title < 3, description < 10,
     category missing, city/country blank, price invalid (<0, NaN, blank when not free/swap).
   - Submit: create -> POST /api/listings with userId/body; edit -> PATCH /api/listings/{id}
     (userId + all fields; price 0 when free/swap). On success: refresh caches (listings,
     detail, my ads, favorites), toast success, navigate to detail (create: new listing id;
     edit: edited id), remove post screen from back stack appropriately.
   - Cancel button navigates back; unsaved-changes confirmation dialog (nice-to-have, localized).
4. Tests: validation rules table-driven; currency/location linkage; priceType free/swap forces 0
   in payload; ImageCompressor instrumented-free test with small bitmap; AI button enable logic.

ACCEPTANCE CRITERIA
- Creating an ad with 1–6 photos, category, condition, price and location succeeds against dev
  backend; new ad appears in My Ads and feed; edit pre-fills and updates; AI suggest fills price
  and shows range; free ad saves price 0 and displays "Free"; images render in detail.
```

---

## P9 — My Ads, Favorites, Account screens

```text
TASK
Implement My Ads management, Favorites screen, Auth screen and Profile screen.

INPUTS / ATTACH
- docs/android-native/04-ui-ux-design-spec.md (§2.5–2.7, §3.3–3.4)
- docs/android-native/03-api-contracts.md (§3, §4, §6–§8)
- docs/android-native/02-data-model-and-business-logic.md (§3.1–3.3)
- Web reference: views/my-ads-view.tsx, views/favorites-view.tsx, auth-dialog.tsx,
  profile-dialog.tsx.

OUTPUTS
1. :feature:myads MyAdsScreen + MyAdsViewModel:
   - Query listings {sellerId = current user, status = all, sort = newest, pageSize = 48}
     (paging optional); title + "Post ad" button.
   - Row/card: thumbnail, status badge (Active/Sold), converted price, title, views + timeAgo,
     location, buttons: Mark sold / Activate -> PATCH {userId, status}; Edit -> navigate post
     with editListingId; Delete -> AlertDialog confirm -> DELETE /api/listings/{id}?userId=
     (or Bearer) -> refresh + toast. Empty state CTA.
   - Repository functions setListingStatus, deleteListing with cache invalidation.
2. :feature:favorites FavoritesScreen + FavoritesViewModel:
   - GET /api/favorites -> grid of ListingCards (2/3/4 cols); pull-to-refresh; skeletons;
     empty state CTA -> home. Unfavorite removes after refresh (invalidate + optimistic).
3. :feature:account AuthScreen (or modal destination):
   - Tabs Login / Register. Fields with validation: email regex, name >= 2 (register), password
     >= 8, confirm == password. Inline error text; error mapping email_in_use -> localized,
     invalid -> wrong credentials, network -> generic. On success invoke AuthRepository,
     invalidate user-scoped caches, navigate back, toast. Guest info box (auth.* keys). Close.
4. :feature:account ProfileScreen:
   - Load user (session or guest me). Fields: name (2–60), email read-only when present,
     country dropdown (ACTIVE_COUNTRIES), city (dropdown of country cities if any else text),
     language radio (ar/de, applies immediately + persists + setLanguageOnServer if logged in).
   - Password section only when user has email && isLoggedIn: current password, new password
     (>= 8); errors wrong_password inline.
   - Save -> updateProfile patch (+ id for guest as per repo), update session cache + prefs;
     if country changed and feed location follows profile (i.e., no city chosen or !touched)
     update locationCountry; toast; handle loading button.
5. Wire routes: myads, favorites, auth, profile in NavHost; profile menu in P4 invokes them.
6. Tests: MyAdsViewModel status/delete actions, Auth validators, Profile patch building.

ACCEPTANCE CRITERIA
- Register -> logout -> login persists ads and favorites; wrong password shows localized error;
  My Ads edit/delete/mark sold works end to end; Favorites grid reacts to heart toggles;
  profile language switch mirrors app instantly.
```

---

## P10 — Chats (inbox, thread, polling, optional realtime/push)

```text
TASK
Implement conversations list and chat thread with REST polling parity, plus optional Socket.IO
realtime and FCM push hooks.

INPUTS / ATTACH
- docs/android-native/04-ui-ux-design-spec.md (§2.5)
- docs/android-native/02-data-model-and-business-logic.md (§3.4)
- docs/android-native/03-api-contracts.md (§8, §11)
- docs/android-native/05-conversion-strategy.md (§Phase 6, §2 Option A #4–#5)
- Web reference: views/chats-view.tsx, chat-thread.tsx, src/lib/chat-socket.ts.

OUTPUTS
1. :core:data ConversationRepository:
   - observeInbox(): Flow from Room + poll GET /api/conversations every 20s while subscribed
     (also refresh on app foreground); expose totalUnread Flow for bottom nav; markRead happens
     server-side on detail GET.
   - getThread(id): GET /api/conversations/{id} -> mark read -> store messages in Room -> emit.
   - sendMessage(id, content): POST messages -> returns {message, reply}; on success upsert both
     into Room, update inbox (lastMessage, lastMessageAt, unread recomputation), refresh; on
     error rethrow mapped error.
   - startConversation(listingId, buyerId) -> conversationId.
   - `ChatRealtimeClient` interface with two impls:
     * NoopRealtime (default): polling only (inbox 20s, thread refresh every 10s while visible
       optional) — guaranteed parity.
     * SocketIoRealtime (behind BuildConfig flag `WS_BASE_URL` non-empty): io.socket:socket.io-client
       connect, emit join for user:{me} and conv:{id}; listen message {conversationId, message},
       conversations-updated {conversationId}, typing {room,userId,name}, typing-stop;
       emit typing / typing-stop; reconnect settings 20 attempts / 1500ms / timeout 8000.
       Forward events into a SharedFlow consumed by repositories/ViewModels.
   - Push hook: token registration call POST /api/devices {token, platform:"android"} (skip if
     endpoint missing/flag off); expose `handlePushConversation(conversationId)` for navigation.
2. :feature:chats ChatsScreen + ChatsViewModel:
   - Compact: list OR thread depending on conversationId arg; thread top-left back returns to
     list. Expanded: two-pane (list 360dp + thread pane or placeholder).
   - List item: listing image (first image), other user name, timeAgo(lastMessageAt), listing
     title, last message preview ("You: " prefix when senderId == me), unread badge, selected state.
   - Empty state with CTA home.
3. :feature:chats ChatThreadScreen/Composable + ThreadViewModel:
   - Header: back (compact), listing thumb + title + converted price (tap -> detail), other user
     name + subtitle ("Replies instantly" if demo seller else "Online").
   - Message list (LazyColumn, reverseLayout=false with autoscroll to last on new items): bubbles
     mine right/primary, other left/card; content; HH:mm timestamp. Grouping not required.
   - Typing indicator (3 animated dots + "<name> is typing") from Socket events; auto-clear 3.5s.
   - Sending to demo seller: while awaiting POST response show waiting/typing indicator; append
     optimistic bubble? Follow web: server returns both message & reply in one request; show a
     temporary sending state then render returned message (+reply) from repository.
   - Composer: OutlinedTextField maxLength 2000, IME Send, send button disabled when blank or
     sending; clear input on send, restore on error + snackbar; typing events throttled 1500ms,
     typing-stop on blur/send (only with SocketIoRealtime).
   - Composer respects keyboard insets; content scrolls to bottom when keyboard opens.
4. Tests: ConversationRepository inbox unread totals, sendMessage repository updates with fake
   API (MockWebServer returns message+reply), ThreadViewModel state transitions, unread badge.

ACCEPTANCE CRITERIA
- Starting chat from a demo-seller listing, sending a message shows the buyer message and the
  auto-reply; inbox unread badge appears when opening chat from another identity is not possible
  (verify via API seeding) — at minimum mark-read clears badge when opening thread; polling
  updates list within 20s; compact back navigation works; RTL bubbles align correctly (mine at
  start/right mirrored).
```

---

## P11 — Ticker hardening + background cache + offline polish

```text
TASK
Finish ticker reliability, WorkManager cache warm-up, offline banners and performance/polish.

INPUTS / ATTACH
- docs/android-native/07-integration-considerations.md (§2–§4)
- docs/android-native/04-ui-ux-design-spec.md (§1.1 motion, §2 states)
- docs/android-native/03-api-contracts.md (§10)

OUTPUTS
1. WorkManager `TickerRefreshWorker` (periodic 15 min, constraints network connected): fetches
   /api/gold-price, stores in Room/DataStore cache; on app start ViewModel shows cached values
   immediately (marked stale until refresh) then refreshes if older than 55s. Foreground refresh
   stays every 60s via lifecycle-aware flow.
2. Offline handling:
   - NetworkMonitor (ConnectivityManager callback) -> StateFlow<Boolean>; global offline banner
     below top bar when offline; repository reads keep serving Room cache; mutations fail with
     localized offline message; retry actions on error states.
   - Cached screens: Home (last feed per filter key), Search (last results per filter),
     Favorites, My Ads, Chats inbox/threads, Categories, Ticker.
3. Performance & polish:
   - Baseline Profile module (`:baselineprofile`) generating startup + home scroll + detail
     open profiles; R8 minify/shrink for release with keep rules for kotlinx.serialization,
     Retrofit, Room, socket.io.
   - Compose stability: immutable data classes (`@Immutable`), stable lambdas, `derivedStateOf`
     for chip/label computations; Coil memory/disk cache tuning; image crossfade 150ms.
   - Animations per tokens: view enter fade+slide 220ms, favorite pop spring, skeleton shimmer,
     lightbox transitions; respect system "remove animations".
   - Startup: baseline profile + lazy Hilt modules; avoid blocking main thread; SplashScreen API
     keeping splash until first home frame.
4. Accessibility pass: contentDescription for icons/buttons using existing keys; min touch target
   48dp; font scale test up to 200% on header, cards, post form, chat; contrast check for
   available/sold/top-ad badges; TalkBack traversal order for bottom bar & header.
5. Tests: Worker test with TestDriver/WorkManagerTestInitHelper; offline repository tests;
   Macrobenchmark startup + scroll (document results).

ACCEPTANCE CRITERIA
- Airplane mode: cached home/favorites/chats visible with offline banner; creating ad shows clear
  error; going online recovers via retry/pull-to-refresh. Cold start baseline recorded; no
  ANRs in StrictMode; TalkBack labels present on all interactive icons.
```

---

## P12a — Backend hardening (Option A, Node/Next.js)

```text
TASK
Harden the existing Next.js backend for native Android clients while preserving backward
compatibility with the web app.

INPUTS / ATTACH
- docs/android-native/03-api-contracts.md (§1–§13, especially §13)
- docs/android-native/02-data-model-and-business-logic.md (§3)
- docs/android-native/01-project-analysis.md (§8 gap list)
- Source repo: src/app/api/**, src/lib/auth.ts, src/lib/chat-service.ts, prisma/schema.prisma.

OUTPUTS
1. Token auth:
   - Export `createSessionToken(userId)`; return `{user, token}` from register/login and
     `{user, token}` from POST /api/me (get-or-create and existing user paths).
   - Middleware/helper `requireUser(req)` reading Authorization: Bearer OR session cookie;
     update ALL routes to derive acting user from token when present:
     * listings: POST uses token user as sellerId (ignore body.userId; 403 on mismatch if body
       given and differs); PATCH/DELETE require owner from token; GET viewerId from token if
       present else query.
     * favorites: identity from token (create/delete favorites for token user).
     * conversations: buyerId/senderId/viewerId from token when present (validate participant).
     * me: GET/PATCH from token; legacy body id accepted only when no token (guest mode).
   - Keep cookie behavior for web. Add tests (vitest/jest or node:test) covering: token required
     for protected actions, IDOR attempt rejected (403), guest legacy flow still works.
2. Uploads: POST /api/uploads (multipart/form-data, field `images`, max 6 files, max 5MB each,
   mime jpeg/png/webp with magic-byte sniff) -> save to `public/uploads/{yyyy}/{mm}/{cuid}.{ext}`
   (configurable UPLOAD_DIR, served statically or via GET /api/uploads/[name]) -> `{urls}`.
   Validate `images` fields in create/update: allow http(s) URLs and data URLs (existing limits).
3. Fixes: PATCH listing forces price=0 for free/swap; category filter uses path prefix
   (`category.path == slug OR startsWith(slug + "/")`); conversations list N+1 replaced by groupBy
   count; rate limiter (in-memory token bucket per IP+user) on auth (10/min), messages (30/min),
   favorites (60/min), uploads (20/min), ai (20/min); trust proxy headers only when configured;
   AUTH_SECRET required in production (fail fast); cookie `secure` when NODE_ENV=production;
   remove `XTransformPort` dependency documentation and expose Socket.IO via dedicated URL env
   `NEXT_PUBLIC_WS_URL` (or keep gateway but document).
4. Push (optional for this prompt, required for native parity enhancement): POST /api/devices
   {token, platform}, store in new Prisma model DeviceToken(userId, token unique, platform,
   createdAt, updatedAt); lib/push.ts using firebase-admin if FIREBASE_SERVICE_ACCOUNT env set;
   in postMessage, after creating message, push notification to recipient's devices (title =
   sender name, body = content preview) and send data {conversationId}. Swallow errors.
5. Dockerfile / deploy notes: env matrix (DATABASE_URL, AUTH_SECRET, UPLOAD_DIR, WS URL, FIREBASE
   vars), Postgres migration note, seed script invocation order (seed-categories, seed, gold-seed).
6. Update README.md backend section + `docs/android-native/03-api-contracts.md` addendum if any
   additive fields (never break existing shapes).

CONSTRAINTS
- Do NOT break the existing web client: additive fields only; legacy body ids still accepted when
  no Authorization header; existing response shapes preserved.
- Keep SQLite working for dev; Prisma migrations must apply cleanly.

ACCEPTANCE CRITERIA
- New automated tests pass; web app still works end-to-end via cookie + body ids; Android
  (Bearer + guest token) can register/login/post/favorite/chat; IDOR tests fail closed;
  multipart upload returns URLs renderable in the web UI; free/swap PATCH stored price is 0.
```

> **P12b — Alternative: rebuild backend in Ktor.** Use this only if Option B is chosen. Prompt:
> "Port every endpoint, business rule and fallback chain in `02-data-model-and-business-logic.md`
> and `03-api-contracts.md` to a Ktor (Netty) + Exposed/HikariCP + PostgreSQL service with the
> same JSON contracts, Bearer auth, scrypt/Argon2 password hashing, multipart uploads, LLM price &
> reply integration via env keys, gold/FX aggregator with the documented fallback chain + scheduled
> refresh, WebSocket/Socket.IO-compatible realtime, FCM push, seed loaders for the exported
> categories/cities data, Dockerfile and contract tests mirroring P13. Share DTOs in a `:shared`
> Kotlin module consumed by the Android app. Deliver OpenAPI spec + migration notes."

---

## P13 — QA / parity verification prompt

```text
TASK
Act as the QA engineer for the Android conversion. Audit the implementation against the parity
matrix and produce a gap report; then fix trivial gaps and write missing tests.

INPUTS / ATTACH
- docs/android-native/05-conversion-strategy.md (§6 parity matrix, §7 test strategy)
- docs/android-native/03-api-contracts.md, 04-ui-ux-design-spec.md
- The Android project source tree.

OUTPUTS
1. `docs/android-native/parity-report.md`: table ID | Status (Pass/Fail/Partial/Not tested) |
   Evidence (test name/file/line or manual steps) | Notes.
2. Automated test additions for failed IDs where feasible:
   - JUnit tests for every seam listed in P13 inputs.
   - Compose UI tests for: search filter apply + chip clear, post ad validation errors, favorite
     toggle, chat send with reply, language switch RTL (assert layoutDirection), theme toggle.
   - Backend contract smoke script `tools/smoke.mjs` (runs against BASE_URL) covering register,
     login, me, categories, listings CRUD, favorites toggle, conversation + message reply,
     ai/price, gold-price; prints pass/fail JSON.
3. Run `./gradlew test lint assembleDebug` and the smoke script (if backend reachable); paste
   summaries and fix straightforward compile/lint/test failures.
4. Manual test script `docs/android-native/manual-test-plan.md` with step-by-step checks for each
   parity ID on devices/emulators, including de/ar, light/dark, SYP/USD/EUR, Syria/Germany/
   Worldwide, offline, slow network, expired session.

CONSTRAINTS
- Do not mark IDs Pass without evidence. If the backend is unreachable, mark "Not tested —
  backend unavailable" and explain how to run.
- Do not introduce new features; scope is parity + quality.

ACCEPTANCE CRITERIA
- parity-report.md covers F1–F24; all unit/UI tests compile and pass; smoke script passes against
  the dev backend; remaining failures have a concrete remediation task with file references.
```

---

## Prompt cheat-sheet (order & dependencies)

| Order | Prompt | Depends on | Key parity IDs |
|---|---|---|---|
| 1 | P1 Foundation | — | F18, F20 (partial) |
| 2 | P2 Data/Room/Assets | P1 | F19 (data) |
| 3 | P3 Network/Auth | P1, P2 | F1, F2, F3 |
| 4 | P4 Shell/Ticker/Location | P3 | F16, F17, F19 |
| 5 | P5 Home/Feed | P4 | F4, F7 (card) |
| 6 | P6 Search | P5 | F5 |
| 7 | P7 Detail | P5, P6 | F6, F9, F21 |
| 8 | P8 Post/Edit + AI | P7 | F10, F11, F12, F15 |
| 9 | P9 MyAds/Favs/Account UI | P8 | F8, F2, F3 (UI) |
| 10 | P10 Chats | P9 | F13, F14 |
| 11 | P12a Backend hardening | parallel (before P10 WS/push) | F24, F15 hosting |
| 12 | P11 Polish/Offline/Perf | P10 | F23, non-functional |
| 13 | P13 QA/Parity | all | all |
