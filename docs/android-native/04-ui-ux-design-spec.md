# 04 — UI/UX & Design Specification

Parity target for the native Android UI. Section 1 describes global patterns and tokens; section 2
each screen; section 3 dialogs/components; section 4 Android-specific layout mapping.

## 1. Global design system

### 1.1 Visual identity ("marketplace" palette)
Amazon-inspired palette with navy header, yellow CTA, teal location text, green availability.
Hex values from the source comments alongside the exact oklch tokens (`globals.css`):

| Token | Light | Dark | Hex reference |
|---|---|---|---|
| background | `oklch(0.938 0.006 197)` | `oklch(0.185 0.014 252)` | `#EAEDED` / navy-dark |
| surface / card | `oklch(1 0 0)` | `oklch(0.225–0.235 0.016 252)` | `#FFFFFF` |
| foreground | `oklch(0.145 0.008 250)` | `oklch(0.96 0.003 250)` | near-black |
| primary (navy) | `oklch(0.29 0.032 254)` | `oklch(0.74 0.1 250)` | `#232F3E` |
| secondary / muted | `oklch(0.965 0.004 197)` | `oklch(0.28 0.014 252)` | light gray |
| muted-foreground | `oklch(0.5 0.012 250)` | `oklch(0.72 0.01 250)` | gray |
| highlight (amber/yellow) | `oklch(0.88 0.17 88)` | `oklch(0.84 0.16 88)` | `#FFD814` |
| success | `oklch(0.53 0.09 168)` | `oklch(0.72 0.1 168)` | `#067D62` |
| destructive | `oklch(0.55 0.19 25)` | `oklch(0.68 0.17 25)` | red |
| border / input | `oklch(0.905 0.004 197)` / `oklch(0.925 ...)` | white 9–12 % alpha | |
| brand / brand-2 | `oklch(0.29 0.032 254)` / `oklch(0.36 0.04 248)` | blue variants | navy gradient |
| accent colors in UI | search accent orange `#FF9900`; location teal `#007185`; bottom-nav active amber `oklch(0.78 0.17 68)`; footer closing strip navy | | |

Radii: base `--radius: 0.875rem`; `lg = radius`, `xl = +4px`, `2xl = +10px`, `3xl = +18px`.
Shadows (cool-tinted, layered): `shadow-1` (resting cards), `shadow-2` (hover/popover),
`shadow-3` (modals/lightbox), `shadow-brand` (navy-tinted for primary CTAs).
Motion: easing `--ease-out-expo cubic-bezier(0.16,1,0.3,1)`, `--ease-spring cubic-bezier(0.34,1.56,0.64,1)`;
durations `fast 140ms`, `base 220ms`, `slow 420ms`, `reveal 640ms`. Respect reduced motion.
Typography: sans **Geist**, mono **Geist Mono**, Arabic **Noto Kufi Arabic**. Headings tracking
`-0.022em`. Use Material 3 typography scale mapped to: display/headline (bold, tight), title
(semibold 16–18 sp), body 14–15 sp, label 12–13 sp.
Effects: aurora gradient + dot-grid hero, glass panels (translucent + blur), card-lift hover,
brand gradient, scroll-reveal (fade/slide-up, staggered 45 ms, max 8 items), shimmer/skeleton
loading, typing dots.
Dark mode: class-based, default **light**, system not followed; user can toggle manually.

### 1.2 App shell & responsive breakpoints
- Breakpoint `md = 768dp`: below = phone (compact), at/above = tablet/desktop (expanded).
- **Header** (sticky top, navy background, becomes glass/blurred after scroll):
  - Left: back chevron/arrow (only when view != home and compact), BrandLogo (S tile gradient +
    "Sell" + gradient "bye") — tapping navigates home.
  - Right cluster (compact → condensed icons only): 
    - **Gold pill**: gold icon + 21K price per gram in display currency (no decimals < 420dp) +
      chevron → popover: live/stale dot, 21K (purity 875) and 24K (999) rows with per-gram price
      and change badge (%, absolute per gram in tooltip/subtitle), footer note, "updated X ago",
      refresh button; error state with retry.
    - **SYP pill**: `$ ⇄ ل.س` + integer rate → popover "1 Dollar = N ل.س" + inverse rows
      (1 SYP ≈ x USD max 3 significant digits, 1,000 SYP, $100), stale warning, updated + refresh.
      Shares the same cached gold-price query.
    - **Location picker** (teal-styled, map-pin + city/country/worldwide label) → popover:
      search field matching English + localized names, "Worldwide" row, region sections (order:
      middle_east, europe, asia, africa, americas) with country rows (flag + localized name +
      listing/city count), expanding a country shows: "Whole country" row + grid of cities.
      Only `ACTIVE_COUNTRIES` (Syria, Germany) are selectable. Selecting calls
      `setLocation(city, country)`.
    - **Language menu** (expanded only): ar/de with flags (globe icon); on phones inside profile menu.
    - **Theme toggle** (sun/moon, expanded only); on phones inside profile menu.
    - **Profile menu** (avatar circle or user icon): displays name + email (or "demo/guest" hint);
      logged-in → "Edit profile"; guest → "Log in / Register"; links: My ads, Favorites, Chats;
      display currency list (SYP, USD, EUR); mobile-only language + theme items; "Post ad";
      "Log out" (logged in) or "New demo identity" (POST /api/me {}).
- **BottomNav** (compact only, fixed, elevated): 5 slots — Home/Browse, Chats (badge = sum of
  unread counts, "9+" cap), center elevated amber circular/pill **+ Post ad**, Favorites, My ads.
  Active item = amber pill/accent; safe-area insets.
- **Footer** (always rendered below content; compact shows the same content stacked; bottom padding
  compensates for BottomNav): brand pitch, benefit badges, top 8 categories (links → search),
  "why Sellbye" bullet list, copyright + year, currency list, navy closing strip with CTA button
  to post an ad.
- Root container max width ≈ 80rem (1280dp) centered, horizontal padding 16dp (compact) / 24dp+.
- Toasts: top-center, rich colors, auto-dismiss (sonner). Android: use Snackbar host at top or
  bottom above BottomNav; keep message keys.
- View transitions: keyed enter animation (fade + slight translate, ~220 ms). Android: Compose
  AnimatedContent or default NavHost transitions.

### 1.3 Localization, RTL and formatting
- Languages: `de` (default LTR) and `ar` (RTL). Setting `ar` mirrors the whole UI (Android:
  `Locale.setDefault` / per-app locale + `LayoutDirection.Rtl`, Compose automatically mirrors
  `start/end` padding and `Row` order).
- Strings: copy `src/lib/i18n/de.ts` (336 keys) and `ar.ts` (336) as resource strings, with `en`
  fallback. Placeholders `{x}`.
- Category names: prefer `names[lang]` from the backend category tree (not `name`, which is
  English); fallback `names.en` → `category.<slug>` dictionary → slug.
- Place names: `placeLabel(city, country, lang)` from bundled place-names data; country/city
  pickers show localized names; flags via ISO-2 emoji (Android: emoji flags render fine; or use
  flag drawables from code).
- Numbers/dates: listing prices formatted en-US with currency symbol (EUR `€`, USD `$`, GBP `£`,
  SYP `ل.س` whole number). Timestamps `HH:mm` in chat. Relative time via date-fns locales de/ar
  (Android equivalent: `DateUtils.getRelativeTimeSpanString` is insufficient for Arabic/German
  grammar matching; implement formatter or accept close approximation — UI test should compare
  key moments).
- Arabic font: apply Noto Kufi Arabic to all text when locale is `ar` (or as fallback family).

## 2. Screen specifications

Flow graph:
```
Home ──search submit──▶ Search ──card──▶ Detail ──chat──▶ Chats(thread)
 │  └─category tile──▶ Search          ▲                  ▲
 ├─featured/latest card──▶ Detail      │                  │
 ├─Post (bottom nav/header/hero CTA)──▶ PostAd ──save──▶ Detail
 ├─Chats → ChatsView (list/thread)
 ├─Favorites → FavoritesView ──card──▶ Detail
 └─MyAds → MyAdsView ──edit──▶ PostAd(edit) ──save──▶ Detail
Back: history stack (max 20) for all views; mobile back button in header.
```

### 2.1 Home (`view=home`)
- **Hero**: aurora + dot-grid background; pill badge (top picks / location), large gradient title,
  subtitle, location line ("Browsing near …" / "… in <country>" / "… worldwide" via
  `home.browsingNear|browsingIn|browsingWorldwide`), hero search form (input + submit button;
  submits → `setSearchQuery`, navigate `search`), two floating stat chips (fresh ads = total from
  an unfiltered/active query; category count).
- **Categories grid**: root categories from `useCategories` (16) rendered as colorful tiles
  (per-slug style mapping `TILE_STYLES`, category icon via icon map, localized name, listing count).
  Tap → navigate `search` with `categorySlug`.
- **Featured carousel**: query `{featured:true, pageSize:8, sort:"newest"}` + location filters;
  horizontal scroll snap row of `ListingCard` (fixed width ~220–260dp). Hidden when empty.
- **Latest grid**: query `{pageSize:20, sort:"newest"}` + location filters; grid columns 2
  (compact) / 3 / 4; infinite "Load more" button (or auto-load in Android Paging); skeleton cards
  while loading; empty state when no results.
- Scroll-reveal on sections.

### 2.2 Search (`view=search`, optional `categorySlug` initial)
- Reads `store.searchQuery`; debounce input changes 120 ms before querying.
- Filter state: `query`, `categorySlug` (initialized from route once), `conditions[]`, `min`, `max`,
  `sort` (`newest` default).
- **Desktop**: sticky left sidebar card with: search input, CategoryTreePicker (with "All
  categories" row + counts), condition checkboxes (new / like_new / good / used), price min/max
  numeric inputs, clear-filters button. **Compact**: a "Filters" button opens a bottom sheet with
  the same content.
- Results header: title (category name or "Search results"), query text, result count + location
  suffix (city/country/worldwide).
- Toolbar: mobile filter button + sort select (`newest`, `price_asc`, `price_desc`, `popular`).
- Active filter chips: search text, selected category, location — each with clear (×).
- Results: grid 2/3/4 cols, `ListingCard`, pageSize 24, "Load more" (`fetchNextPage`).
- States: loading skeletons; empty state ("no results" + clear filters button).
- Query params built as in `useListings` (`q`, `category`, `conditions`, `min`, `max`,
  `location`/`country` from store, `sort`, `viewerId`, `page`, `pageSize`).

### 2.3 Listing detail (`view=detail`, `listingId`)
Data: `GET /api/listings/{id}?viewerId=`; on mount call view counter once per listingId.
- Back link/button to previous view.
- **Gallery** (left/top, aspect 4:3 on desktop, square-ish on mobile): crossfade images; featured
  "Top ad" badge; image counter `n/total`; prev/next arrows (desktop, hover); thumbnail strip;
  placeholder/icon when no images. Tap image → **Lightbox**: full-screen black/translucent
  backdrop, swipe horizontally (threshold ≥40px), arrow keys, Esc/close button, image counter,
  thumbnail strip.
- **Info column**: title (h1), meta chips row: condition (localized), delivery ("Shipping" /
  "Pickup only"), views (`n views` formatted), category name (localized). Location line (flag +
  localized place). Description (`whitespace-pre-line`). Definition list: Condition, Price type
  label, Posted `timeAgo`, Ad ID = last 8 chars of id uppercased.
- **Sticky action panel** (right column desktop, below on mobile): gradient price box (converted
  price via `displayPrice`; free/swap label), price-type hint text, primary button **Chat with
  seller** (disabled "Your ad" when viewer is seller; otherwise `POST /api/conversations
  {listingId, buyerId}` → navigate `chats` with `conversationId`), secondary **Save** toggle
  (heart; disabled for own ad; optimistic via favorite mutation), **Share** (copies listing link —
  on Android use share sheet with `https://<host>/listing/{id}` deep link or text), disabled sold
  banner when `status=sold`.
- **Seller card**: avatar circle with initials + deterministic color, name, "Verified" badge
  (BadgeCheck) when `!isDemoSeller`, "Member since <year>" + city, replies-fast / active-seller
  badges.
- **Safety tips**: card with 4 numbered localized tips.
- **Similar ads**: horizontal carousel of up to 6 `ListingCard`s from response `similar`.
- Error/404 state with back. Loading skeleton mirroring layout.

### 2.4 Post / Edit ad (`view=post`, optional `editListingId`)
Mode: create, or edit when `editListingId` is set (prefill once from `GET /api/listings/{id}`).
Sections (single scrollable form, card sections):
1. **Photos**: picker button (`image/*`, multiple; up to 6 total, remaining count shown). Each
   picked file → client compress (`fileToResizedDataUrl`: max edge 1000 px, JPEG 0.75) → preview
   grid with remove (×) buttons; first photo carries "Cover" badge. (Android: Photo Picker
   `PickMultipleVisualMedia(6)`, compress with BitmapFactory + Exif transpose, downscale to 1000 px,
   JPEG 75%; upload via multipart — the base64 data-URL path is only for web parity.)
2. **Title**: text field maxLength 100, character counter (e.g. `12/100`).
3. **Description**: textarea rows 5, maxLength 5000, counter.
4. **Category**: `CategoryTreePicker` (same as search, no "All" row).
5. **Condition**: select (new / like_new / good / used).
6. **Price type**: select (fixed / negotiable / free / swap). If `free` or `swap` → price and
   currency fields hidden and price forced 0.
7. **Price & currency**: numeric price input (>= 0) + currency select (SYP, USD, EUR). **AI price
   button** ("Check price with AI"): enabled when title trimmed length ≥ 3 and category selected;
   calls `POST /api/ai/price {title, categorySlug (selected node slug/path), categoryName
   (localized name), condition, currency, description}`; on success fills price with
   `suggestion.suggested` and shows hint with min–max range + source (AI / heuristic); spinner
   while pending; error toast on failure.
8. **Delivery**: checkbox/toggle "Offering shipping/delivery".
9. **Location**: country select (ACTIVE_COUNTRIES localized) + city input with suggestions
   (datalist/chips for `citiesOf(country)`), city can be typed freely; choosing a known city updates
   country and currency to that city's country currency; changing country resets incompatible city
   and sets currency from country.
10. Actions: Cancel (back) and primary **Publish ad** / **Save changes** (spinner while pending).
Validation (toast errors, no submit): title < 3, description < 10, category missing, city/country
missing, price invalid (< 0 / NaN / empty). Submit → `POST /api/listings` (create) or
`PATCH /api/listings/{id}` (edit, sending all fields) → success toast → invalidate → navigate to
detail of created/updated listing.

### 2.5 Chats (`view=chats`, optional `conversationId`)
- Data: `useConversations(viewerId)` (refetch 20 s); detail via `useConversationDetail(id, viewerId)`.
- Join socket rooms: `user:{me}` + `conv:{id}` for every conversation (leave on unmount).
- **Desktop (expanded)**: two-pane. Left pane (~24rem) conversation list; right pane active
  `ChatThread` or empty-state placeholder ("select a conversation").
- **Mobile (compact)**: show either list or thread — if `route.conversationId` set show thread with
  back button (clears conversationId / navigates chats list); else list.
- **Conversation list item**: listing thumbnail (first image, fallback icon), other user's name
  (or listing title context), relative last activity time, listing title truncated, last message
  preview (prefix "You:" when `senderId == me`), unread badge (count, hide 0), selected highlight.
  Order = server order (`lastMessageAt desc`).
- **Empty state**: icon, message, button to browse ads (home).
- **ChatThread**:
  - Header: back button (mobile), listing thumbnail + title + converted price (tap → detail),
    other user name + status line ("Replies instantly" for demo sellers, "Online" otherwise).
  - Messages list (LazyColumn): bubbles — mine = right-aligned navy/primary, other = left-aligned
    card; text + `HH:mm` timestamp; auto-scroll to bottom on new messages/initial load.
  - Typing indicator: three animated dots + "<name> is typing" (from socket events; auto-clear
    3.5 s after last).
  - While awaiting demo-seller reply after send: pending indicator/waiting state (request is
    synchronous; show sending/typing state until response).
  - Composer: text field maxLength 2000, send button (disabled when blank/sending). Enter sends
    (web form); Android: IME Send action. On send: optimistic clear, restore text on error toast;
    invalidate messages + conversations; typing events: emit `typing` throttled 1.5 s while input
    changes, `typing-stop` on blur/submit.

### 2.6 Favorites (`view=favorites`)
Header ("Favorites" + count), grid of `ListingCard` from `GET /api/favorites?userId=` (2/3/4 cols),
loading skeletons, empty state with icon + CTA to home. Unfavoriting from a card removes it on
next refetch (invalidate favorites).

### 2.7 My ads (`view=myads`)
Query: `GET /api/listings?sellerId={me}&status=all&sort=newest&pageSize=48` (+ viewerId).
Header with title + "Post ad" button. List of cards/rows, each: thumbnail, status badge
(Active green / Sold neutral), converted price, title, views + `timeAgo`, location, and action
buttons: **Mark sold** (active) or **Activate** (sold) → `PATCH {userId, status}`; **Edit** →
navigate `post` with `editListingId`; **Delete** → confirm AlertDialog → `DELETE
/api/listings/{id}?userId=` → toast + invalidate. Empty state with CTA to post first ad.

## 3. Dialogs & shared components

### 3.1 ListingCard (grid card)
Aspect-square image (`object-cover`), hover scale + subtle pointer parallax (web only), dark
bottom scrim, badges top-left: "Top ad" if featured, "Available" if active; "Sold" overlay across
image when sold. Favorite heart top-right (stops propagation; pop animation; optimistic toggle).
Below: bold price (converted), title max 2 lines, row with flag + city, relative time. Whole card
opens detail. Skeleton variant for loading. Compose: `Card` + `AsyncImage` (Coil) + badges
overlay; Ripple; contentDescription for heart and card.

### 3.2 CategoryTreePicker
Header row showing current selection label + hint. Collapsible tree: closed branch row tap =
expand; open branch row tap = select; leaf row tap = select; chevron button toggles
expand/collapse independently. Indentation by depth, vertical guide line, listing count per node
(if > 0), optional "All categories" first row. Selected node highlighted. Accessibility roles
tree/treeitem. Compose: nested `Column` with animated expand or `LazyColumn` flattened options.

### 3.3 AuthDialog
Modal with two tabs: **Login** (email, password) and **Register** (name, email, password ≥ 8,
confirm password). Client validation: email regex, name ≥ 2, password ≥ 8, confirm equal; inline
errors. Error mapping: `email_in_use` → localized "email in use", `invalid` → "wrong credentials",
otherwise generic. On success: `setAuthUser`, if user.country and location not touched →
`setLocation(null, user.country)`, set UI language to user language if valid, invalidate `["me"]`
and user-scoped queries, toast, close. Info box explaining guest/demo identity and that an account
keeps ads/chats across devices.

### 3.4 ProfileDialog
Loads current user (`GET /api/me` if logged in, else `POST /api/me {id}`). Fields: name (2–60),
email (read-only, shown when present), country select (ACTIVE_COUNTRIES), city (select of country's
cities if any else free input), language select (ar/de). Password section visible only for
logged-in users with email: current password + new password (≥ 8). Save → `PATCH /api/me`
(+ `id` for guests) → update Zustand/store (`setUser` or `setAuthUser`-like update preserving login
state), if country changed and feed was following profile → follow new country, invalidate `["me"]`,
toast. Error `wrong_password` shown inline. (Changing language here also updates app language.)

### 3.5 Lightbox, Delete AlertDialog, Popovers
- Lightbox: full-screen, swipe, keyboard arrows, Esc, counter, thumbnails.
- Delete confirmation: title, description, Cancel + destructive Delete.
- Gold/SYP/Location popovers: anchored dropdown panels, dismiss on outside tap/back.
  Android: `DropdownMenu`, `ModalBottomSheet`, or `Popup` with scrim.

## 4. Android/Compose implementation notes

1. **Navigation:** `NavHost` with routes `home`, `search?category=`, `detail/{id}`, `post?editId=`,
   `chats?conversationId=`, `favorites`, `myads`, optional `settings`. Replace Zustand history with
   NavController back stack; keep `Route` concept for deep links (listing share links
   `https://<host>/listing/{id}` → detail; add App Links intent filter).
2. **Adaptive layout:** `WindowSizeClass`: compact → BottomNav visible, header icons minimal,
   location/language/theme in profile menu; expanded/medium → NavigationRail or keep header-only
   layout (parity: header cluster + footer), chats two-pane. Ensure edge-to-edge + insets.
3. **Header on compact** has many actions: keep gold pill + SYP pill (can be inside a "markets"
   row or horizontally scrollable chip strip under the brand row) to avoid crowding; document any
   deviation in the parity report.
4. **Compose equivalents:** `LazyVerticalGrid`, `HorizontalPager` (gallery/lightbox), `PagerState`,
   `ModalBottomSheet` (filters), `TabRow` (auth), `AlertDialog`, `ExposedDropdownMenuBox`,
   `FlowRow` (chips), `PullToRefreshBox` (feed refresh), `SnackbarHost`.
5. **Images:** Coil 3 with crossfade; placeholder shimmer; `contentScale = Crop`; remote seed URLs
   and future CDN URLs need `https` (some seed URLs may be http? they are https z-cdn).
6. **Theming:** MaterialTheme with custom `ColorScheme` from tokens above; default light, manual
   dark toggle persisted in DataStore; dynamic color OFF (brand fidelity). Arabic font family
   applied when locale is ar.
7. **Accessibility:** min touch target 48dp, content descriptions from existing `aria-label`/i18n
   keys, RTL mirroring, font scaling up to 200 % without clipping buttons (use `FlowRow` for chips).
8. **Haptics & feedback:** light haptic on favorite/post; snackbars for all toast events listed
   in screens.
