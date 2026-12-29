# Sellbye Deployment Guide

This guide covers running the Sellbye web platform (Next.js 16 + Prisma/SQLite) in production
and producing the Android release artifact.

## 1. Environment Variables

Copy `.env.example` to `.env` and fill in:

| Variable | Required | Description |
| --- | --- | --- |
| `DATABASE_URL` | yes | SQLite path relative to `prisma/schema.prisma` (`file:../db/custom.db`) or an absolute path (`file:/app/db/custom.db` in Docker) |
| `AUTH_SECRET` | yes (production) | Random secret ≥ 16 chars used to sign session tokens (`openssl rand -hex 32`). Without it, production uses an ephemeral secret and sessions reset on restart |
| `PUBLIC_BASE_URL` | recommended | Public HTTPS origin (e.g. `https://sellbye.example.com`) used for absolute upload URLs; falls back to request headers |
| `UPLOAD_DIR` | optional | Directory for uploaded listing images (default `./uploads`) |
| `PORT` / `HOSTNAME` | optional | Server bind settings (default `3000` / `0.0.0.0` in Docker) |
| `RATE_LIMIT_DISABLED` | optional | `1` disables per-IP rate limits (only for load/stress testing) |

## 2. Build & Run Without Docker

```bash
bun install
bunx prisma generate
bun run db:push        # only needed for a fresh database
bun prisma/seed-categories.ts   # required for a fresh database (category tree)
bun prisma/seed.ts     # optional: demo listings
bun run typecheck
bun run test           # unit tests (bun test)
bun run build          # next build + copy static assets into .next/standalone
bun run start          # production server on port 3000
```

Verify a running server (any environment):

```bash
BASE_URL=http://127.0.0.1:3000 bun run smoke
```

The smoke test creates two guest identities, posts/edits/deletes listings, uploads an image,
toggles favorites, starts a conversation and sends a message, then cleans up the listings.

## 3. Docker / Compose (recommended)

```bash
# .env in the project root, at minimum:
#   AUTH_SECRET=<openssl rand -hex 32>
docker compose up -d --build
docker compose ps
curl http://127.0.0.1:3000/api/health
```

- The image builds a clean schema-only SQLite database with the category tree; no runtime
  database is committed to Git.
- Named volumes persist `/app/db` (SQLite, seeded from the image on first start) and `/app/uploads` (images).
- The image exposes `GET /api/health` (DB connectivity + config status) and uses it as
  `HEALTHCHECK`.
- Set `PUBLIC_BASE_URL` to your HTTPS origin so uploaded image URLs remain absolute and
  cacheable behind proxies.

### Putting it behind HTTPS

Terminate TLS at a reverse proxy or tunnel (Caddy, nginx, Cloudflare Tunnel, Traefik) and
forward to `127.0.0.1:3000` with `X-Forwarded-Proto` / `X-Forwarded-Host` set (Caddy and
Cloudflare do this automatically). Session cookies switch to `Secure` automatically when the
forwarded protocol is HTTPS.

## 4. Database Notes

- SQLite (`db/custom.db`) is sufficient for a single-node deployment; back up the file (or the
  `sellbye-db` volume) regularly.
- For horizontal scaling, switch `prisma/schema.prisma` to PostgreSQL and update `DATABASE_URL`.
- Uploaded images live on local disk (`UPLOAD_DIR`); use a persistent volume or shared storage
  when running multiple replicas.

## 5. API Hardening Summary

- **Sessions**: HMAC-SHA256 stateless tokens (30-day TTL) via httpOnly cookie (web) or
  `Authorization: Bearer` (native apps). `POST /api/auth/login`, `/api/auth/register`,
  `POST /api/me` and `GET /api/me` return a token in the JSON body.
- **Identity enforcement**: user-scoped and mutating endpoints resolve the actor from the
  session; claiming a different `userId` in the body/query returns `403 forbidden`. Requests
  without any session keep the legacy behaviour (claimed id) so web guests continue to work.
  `POST /api/me {}` always creates a fresh guest identity.
- **Uploads**: `POST /api/uploads` (multipart field `images`, ≤ 6 files, ≤ 5 MB each) validates
  magic bytes (JPEG/PNG/WebP), stores UUID-named files and returns `{ urls }`. Files are served
  by `GET /api/uploads/[name]` with `nosniff` and immutable caching.
- **Rate limiting**: per-IP sliding windows on auth, guest creation, uploads, AI pricing,
  listing mutations, favorites and messaging (`429 rate_limited` + `Retry-After`).
- **Headers**: `nosniff`, `X-Frame-Options: DENY`, referrer policy, permissions policy, HSTS;
  `X-Powered-By` removed.
- **Input checks**: free/swap listings always persist price `0` (create and edit); category
  filters match all recursive descendants; deleted listings are hidden and cannot be viewed,
  favorited or chatted about.

## 6. Android Release

See [`../../sellbye-android/README.md`](../../sellbye-android/README.md) for build instructions, API base
URL configuration, keystore signing via environment variables and the Google Play checklist.
