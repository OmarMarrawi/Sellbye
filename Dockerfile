# syntax=docker/dockerfile:1

FROM oven/bun:1.3-slim AS deps
WORKDIR /app
COPY package.json bun.lock ./
RUN bun install --frozen-lockfile

FROM oven/bun:1.3-slim AS builder
WORKDIR /app
RUN apt-get update -y && apt-get install -y --no-install-recommends openssl ca-certificates \
  && rm -rf /var/lib/apt/lists/*
COPY --from=deps /app/node_modules ./node_modules
COPY . .
ENV NEXT_TELEMETRY_DISABLED=1 \
    DATABASE_URL="file:../db/custom.db"
# Create a clean schema-only SQLite database (plus the category tree) at image
# build time; runtime user data lives only in the mounted volume.
RUN bunx prisma generate \
  && bunx prisma db push --skip-generate \
  && bun prisma/seed-categories.ts \
  && bun run build

FROM oven/bun:1.3-slim AS runner
WORKDIR /app
RUN apt-get update -y && apt-get install -y --no-install-recommends openssl ca-certificates curl \
  && rm -rf /var/lib/apt/lists/*
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0 \
    DATABASE_URL="file:/app/db/custom.db" \
    UPLOAD_DIR="/app/uploads"

# Standalone server + static assets + Prisma schema (needed for SQLite path resolution)
COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static
COPY --from=builder /app/public ./public
COPY --from=builder /app/prisma ./prisma
COPY --from=builder /app/db ./db
RUN mkdir -p /app/uploads && chown -R bun:bun /app

USER bun
EXPOSE 3000
VOLUME ["/app/db", "/app/uploads"]

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD curl -fsS http://127.0.0.1:3000/api/health || exit 1

CMD ["bun", "server.js"]
