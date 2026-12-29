/**
 * Cross-platform production start for the standalone build.
 * Usage: bun run start   (PORT / HOSTNAME via environment, defaults 3000 / 0.0.0.0)
 */
import path from "path";
import { fileURLToPath } from "url";

process.env.NODE_ENV = "production";

// Relative SQLite URLs in .env are documented relative to prisma/schema.prisma;
// make them absolute so the standalone server finds the project database.
const dbUrl = process.env.DATABASE_URL;
if (dbUrl?.startsWith("file:")) {
  const raw = dbUrl.slice("file:".length);
  const [filePath, query] = raw.split("?", 2);
  if (filePath && !path.isAbsolute(filePath)) {
    const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
    const absolute = path.resolve(root, "prisma", filePath);
    process.env.DATABASE_URL = `file:${absolute}${query ? `?${query}` : ""}`;
  }
}

await import("../.next/standalone/server.js");
