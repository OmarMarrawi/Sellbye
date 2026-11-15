/**
 * Seeds the GoldPriceSnapshot baseline so the ticker can show a 24h change
 * right away. Inserts the current live spot price (fetched from
 * api.gold-api.com) as a "24h ago" reference for XAU and XAG.
 *
 * Run once: bun run prisma/gold-seed.ts
 */
import { PrismaClient } from "@prisma/client";

interface GoldApiResponse {
  price?: number;
  symbol?: string;
  updatedAt?: string;
}

async function fetchPrice(symbol: "XAU" | "XAG"): Promise<number | null> {
  try {
    const res = await fetch(`https://api.gold-api.com/price/${symbol}`, {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(8000),
      cache: "no-store",
    });
    if (!res.ok) return null;
    const json = (await res.json()) as GoldApiResponse;
    return typeof json.price === "number" ? json.price : null;
  } catch {
    return null;
  }
}

async function main() {
  const db = new PrismaClient();
  try {
    const existing = await db.goldPriceSnapshot.count();
    if (existing > 0) {
      console.log(`gold-price seed: ${existing} snapshots already present, skipping.`);
      return;
    }

    const [xau, xag] = await Promise.all([fetchPrice("XAU"), fetchPrice("XAG")]);
    if (xau === null || xag === null) {
      console.warn("gold-price seed: upstream unavailable, no baseline written.");
      return;
    }

    // Baseline reference 24h in the past so the ticker has a real anchor.
    const baselineAt = new Date(Date.now() - 24 * 60 * 60_000);
    await db.goldPriceSnapshot.createMany({
      data: [
        { metal: "XAU", usdPerOunce: xau, source: "gold-api.com", fetchedAt: baselineAt },
        { metal: "XAG", usdPerOunce: xag, source: "gold-api.com", fetchedAt: baselineAt },
      ],
    });
    console.log(
      `gold-price seed: baseline written XAU=${xau} XAG=${xag} at ${baselineAt.toISOString()}`,
    );
  } finally {
    await db.$disconnect();
  }
}

main().catch((err) => {
  console.error("gold-price seed failed", err);
  process.exit(1);
});
