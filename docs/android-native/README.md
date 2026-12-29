# Sellbye → Android Native: Documentation Package

This package is the single source of truth for converting the **Sellbye** web marketplace
(Next.js 16 + React 19 + Prisma/SQLite + Socket.IO mini-service) into a **native Android app**
(plus the backend changes it needs). It is written so that both human engineers and AI coding
agents can execute the migration without re-reading the whole web codebase.

## Contents

| # | File | Purpose |
|---|------|---------|
| 01 | [01-project-analysis.md](./01-project-analysis.md) | In-depth review of current architecture, technologies, features (frontend + backend), data volumes, known gaps |
| 02 | [02-data-model-and-business-logic.md](./02-data-model-and-business-logic.md) | Prisma schema, DTOs, validation rules, data flows, AI, chat, gold/FX pricing, geo, taxonomy, i18n logic |
| 03 | [03-api-contracts.md](./03-api-contracts.md) | Every REST endpoint + Socket.IO events with exact request/response/error contracts and Kotlin model sketches |
| 04 | [04-ui-ux-design-spec.md](./04-ui-ux-design-spec.md) | Screen-by-screen UI/UX spec, navigation, component behavior, design tokens, responsive/RTL rules |
| 05 | [05-conversion-strategy.md](./05-conversion-strategy.md) | Target Android architecture, stack, module-by-module mapping, phased plan, backend options, parity matrix, test strategy |
| 06 | [06-ai-prompts.md](./06-ai-prompts.md) | Copy-paste prompt pack for AI programmers (master prompt, module prompts, QA prompt), each with inputs/outputs/acceptance criteria |
| 07 | [07-integration-considerations.md](./07-integration-considerations.md) | Platform limitations, performance, security, Play Store, notifications, offline, risks & mitigations |

> Existing German end-user documentation in `docs/Sellbye-Android-Dokumentation*` is unrelated and
> was **not** modified. The existing `android-twa/` wrapper (WebView/TWA) is a stop-gap; this
> package targets a **true native rewrite**.

## How to use this package

1. **Humans:** read 01 → 05 first (≈45 min), then skim 06/07 before starting a sprint.
2. **AI agents:** always prepend the **Master Context Prompt (P0)** from `06-ai-prompts.md` to any
   module prompt, and attach the relevant section of `03-api-contracts.md` / `04-ui-ux-design-spec.md`
   as context. The master prompt carries the non-negotiable conventions.
3. **Definition of Done** for the whole migration = every row of the parity matrix in
   `05-conversion-strategy.md` is checked and the acceptance tests in P13 pass.

## Executive summary

- **Product:** Sellbye, a global classifieds marketplace (post / search / favorite / chat about ads)
  with live gold & silver spot prices, Syrian Pound (SYP) exchange rate, AI price suggestions and
  AI auto-replies from demo sellers. UI languages: Arabic (RTL) and German (LTR); English is only
  the fallback dictionary. Currencies selectable: SYP, USD, EUR (GBP supported in backend).
- **Current client:** single-page React app with state-driven navigation (Zustand), no URL routes,
  TanStack Query for server state, custom lightweight i18n, Tailwind 4 + shadcn/Radix components,
  localStorage prefs, PWA manifest + minimal service worker, plus a TWA wrapper.
- **Current backend:** Next.js Route Handlers (REST) on Node/Bun, Prisma + SQLite, custom stateless
  session (HMAC-signed token in an httpOnly cookie), images stored as base64 data URLs in SQLite,
  a separate Socket.IO mini-service on port 3003 for realtime chat events, and an LLM SDK
  (`z-ai-web-dev-sdk`) for price suggestions and demo-seller replies.
- **Core decision:** a marketplace is inherently multi-user, so the Android app **cannot** embed
  the backend. Recommended: **native Kotlin + Jetpack Compose client** against the existing REST
  API, hardened with token auth + real image hosting + push notifications (Option A in file 05).
  Rebuilding the backend in Kotlin/Ktor is documented as Option B for full-stack Kotlin teams.
- **Biggest migration hazards (details in 07):** userId-as-identity authorization model, base64
  images inside JSON/SQLite, httpOnly-cookie session in a native client, Socket.IO port-gateway
  pattern (`/?XTransformPort=3003`) which is hosting-specific, 60-second gold ticker vs Android
  background limits, RTL/Arabic typography, and external seed image URLs.

## Recommended target stack (short form)

| Concern | Choice |
|---|---|
| Language / UI | Kotlin 2.x, Jetpack Compose + Material 3 |
| Architecture | MVVM + unidirectional state (ViewModel + UiState), Repository layer |
| DI | Hilt |
| Navigation | Navigation Compose with type-safe routes mirroring `View` enum |
| Networking | Retrofit + OkHttp + kotlinx.serialization (or Ktor Client) |
| Local persistence | Room (cache/offline), DataStore Preferences (`sellbye-prefs` replacement) |
| Paging | Paging 3 (infinite listings) |
| Images | Coil 3 + Android Photo Picker + client-side compression (max edge 1000 px, JPEG 75) |
| Realtime | REST polling first; `io.socket:socket.io-client` (or OkHttp WebSocket) as enhancement |
| Background | WorkManager (gold/FX ticker cache warm-up), FCM for chat push (new backend feature) |
| Security | Encrypted token storage (DataStore + Tink / EncryptedSharedPreferences), HTTPS only |
| Min / target SDK | minSdk 24, targetSdk 36 (matches existing TWA manifest) |
