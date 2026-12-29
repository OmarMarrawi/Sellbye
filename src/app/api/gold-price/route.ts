import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import type { Currency, GoldPriceDTO, MetalQuoteDTO, MetalSymbol } from "@/lib/types";

export const dynamic = "force-dynamic";

/**
 * Gold & silver spot price API for the ticker above the search field.
 *
 * Data flow:
 *   1. goldprice.org (rich: includes 24h change) - guarded by a circuit breaker
 *   2. gold-api.com  (live spot for XAU/XAG, no change data)
 *      24h change reference for gold: Binance PAXGUSDT (1:1 gold-backed,
 *      real 24h change) -> Yahoo futures daily closes (GC=F/SI=F, spot-
 *      calibrated) -> own DB snapshot history. Silver: Yahoo -> DB history.
 *   3. latest DB snapshots (stale=true)
 *   4. built-in constants (stale=true)
 *
 * FX rates: frankfurter.dev -> open.er-api.com -> static constants.
 * Every successful refresh writes snapshots into SQLite; the 24h change is
 * derived by comparing against the snapshot closest to 24h ago.
 */

const GRAMS_PER_OUNCE = 31.1034768;
const CACHE_TTL_MS = 60_000;
const UPSTREAM_TIMEOUT_MS = 6_000;
const GOLDPRICE_COOLDOWN_MS = 10 * 60_000;
const SNAPSHOT_WRITE_INTERVAL_MS = 55_000;
const SNAPSHOT_RETENTION_MS = 8 * 24 * 60 * 60_000;

const FALLBACK_QUOTES: Record<MetalSymbol, number> = {
  XAU: 3887.6,
  XAG: 48.65,
};

/** Syrian pound per USD (unofficial market rate, refreshed from the FX API). */
const FALLBACK_SYP_PER_USD = 12_800;

const FALLBACK_RATES: Record<Currency, number> = {
  USD: 1,
  EUR: 0.905,
  GBP: 0.756,
  SYP: FALLBACK_SYP_PER_USD,
};

/* ------------------------- in-process state ------------------------- */

let cache: { data: GoldPriceDTO; expiresAt: number } | null = null;
let goldpriceBlockedUntil = 0;
let lastSnapshotWriteAt = 0;

/* ----------------------------- helpers ------------------------------ */

function round(value: number, digits = 2): number {
  const f = 10 ** digits;
  return Math.round(value * f) / f;
}

async function fetchJson<T>(url: string): Promise<T | null> {
  try {
    const res = await fetch(url, {
      headers: {
        Accept: "application/json",
        "User-Agent":
          "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36",
      },
      signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
      cache: "no-store",
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

function buildQuote(
  usdPerOunce: number,
  previousCloseUsdPerOunce: number | null,
): MetalQuoteDTO {
  const ounce = round(usdPerOunce, 4);
  const ref =
    previousCloseUsdPerOunce !== null && previousCloseUsdPerOunce > 0
      ? previousCloseUsdPerOunce
      : null;
  return {
    usdPerOunce: ounce,
    usdPerGram: round(ounce / GRAMS_PER_OUNCE, 6),
    changeUsdPerOunce: ref !== null ? round(ounce - ref) : null,
    changePercent: ref !== null ? round(((ounce - ref) / ref) * 100, 2) : null,
    previousCloseUsdPerOunce: ref,
  };
}

/* --------------------------- price sources -------------------------- */

interface GoldpriceOrgResponse {
  items?: Array<{
    curr?: string;
    xauPrice?: number;
    xagPrice?: number;
    chgXau?: number;
    chgXag?: number;
    xauClose?: number;
    xagClose?: number;
  }>;
}

async function fetchGoldpriceOrg(): Promise<{
  gold: MetalQuoteDTO;
  silver: MetalQuoteDTO;
} | null> {
  if (Date.now() < goldpriceBlockedUntil) return null;
  const json = await fetchJson<GoldpriceOrgResponse>(
    "https://data-asg.goldprice.org/dbXRates/USD",
  );
  const item = json?.items?.find((i) => i.curr === "USD");
  if (!item?.xauPrice || !item?.xagPrice) {
    // Rate-limited or unavailable - give it a rest before the next try.
    goldpriceBlockedUntil = Date.now() + GOLDPRICE_COOLDOWN_MS;
    return null;
  }
  goldpriceBlockedUntil = 0;
  return {
    gold: buildQuote(item.xauPrice, item.xauClose ?? null),
    silver: buildQuote(item.xagPrice, item.xagClose ?? null),
  };
}

interface GoldApiResponse {
  currency?: string;
  name?: string;
  price?: number;
  symbol?: string;
  updatedAt?: string;
}

async function fetchGoldApi(): Promise<{
  gold: number;
  silver: number;
  fetchedAt: string;
} | null> {
  const [xau, xag] = await Promise.all([
    fetchJson<GoldApiResponse>("https://api.gold-api.com/price/XAU"),
    fetchJson<GoldApiResponse>("https://api.gold-api.com/price/XAG"),
  ]);
  if (typeof xau?.price !== "number" || typeof xag?.price !== "number") return null;

  const stamps = [xau.updatedAt, xag.updatedAt]
    .map((s) => (s ? Date.parse(s) : Number.NaN))
    .filter((n) => !Number.isNaN(n));
  const fetchedAt = stamps.length
    ? new Date(Math.max(...stamps)).toISOString()
    : new Date().toISOString();

  return { gold: xau.price, silver: xag.price, fetchedAt };
}

interface FrankfurterResponse {
  rates?: Record<string, number>;
}

interface ErApiResponse {
  rates?: Record<string, number>;
}

/**
 * Syrian pound (SYP) per 1 USD. frankfurter.dev does not cover SYP, so we
 * always pull it from open.er-api.com (free, no key) with a static fallback.
 */
async function fetchSypPerUsd(): Promise<{ sypPerUsd: number; sypStale: boolean }> {
  const er = await fetchJson<ErApiResponse>("https://open.er-api.com/v6/latest/USD");
  const syp = er?.rates?.SYP;
  if (typeof syp === "number" && syp > 0) {
    return { sypPerUsd: round(syp, 2), sypStale: false };
  }
  return { sypPerUsd: FALLBACK_SYP_PER_USD, sypStale: true };
}

interface YahooChartResponse {
  chart?: {
    result?: Array<{
      meta?: { regularMarketPrice?: number; chartPreviousClose?: number };
      indicators?: { quote?: Array<{ close?: (number | null)[] }> };
    }>;
  };
}

/**
 * Yahoo Finance futures (GC=F / SI=F): daily closes are free and reliable.
 * Returns the previous daily close plus the current futures price so the
 * future/spot basis can be calibrated away.
 */
async function fetchYahooFuture(
  symbol: string,
): Promise<{ prev: number; now: number } | null> {
  const json = await fetchJson<YahooChartResponse>(
    `https://query1.finance.yahoo.com/v8/finance/chart/${symbol}?range=5d&interval=1d`,
  );
  const result = json?.chart?.result?.[0];
  const closes = (result?.indicators?.quote?.[0]?.close ?? []).filter(
    (c): c is number => typeof c === "number" && c > 0,
  );
  if (closes.length === 0) return null;
  const now = result?.meta?.regularMarketPrice ?? closes[closes.length - 1];
  const prev =
    closes.length >= 2 ? closes[closes.length - 2] : result?.meta?.chartPreviousClose;
  if (typeof prev === "number" && prev > 0 && typeof now === "number" && now > 0) {
    return { prev, now };
  }
  return null;
}

async function fetchYahooRefs(): Promise<{
  XAU?: { prev: number; now: number };
  XAG?: { prev: number; now: number };
}> {
  const [gc, si] = await Promise.all([
    fetchYahooFuture("GC=F"),
    fetchYahooFuture("SI=F"),
  ]);
  return { XAU: gc ?? undefined, XAG: si ?? undefined };
}

interface BinanceTickerResponse {
  symbol?: string;
  lastPrice?: string;
  priceChangePercent?: string;
}

/**
 * Binance 24h ticker for PAXGUSDT - a fully gold-backed token (1 PAXG = 1
 * troy ounce). Its relative 24h change tracks spot gold closely, giving us
 * a real 24h change without any API key.
 */
async function fetchPaxgChangePercent(): Promise<number | null> {
  const json = await fetchJson<BinanceTickerResponse>(
    "https://api.binance.com/api/v3/ticker/24hr?symbol=PAXGUSDT",
  );
  const pct = Number(json?.priceChangePercent);
  return Number.isFinite(pct) ? pct : null;
}

async function fetchRates(): Promise<{
  rates: Record<Currency, number>;
  fxSource: string;
} | null> {
  const fx = await fetchJson<FrankfurterResponse>(
    "https://api.frankfurter.dev/v1/latest?base=USD&symbols=EUR,GBP",
  );
  const eur = fx?.rates?.EUR;
  const gbp = fx?.rates?.GBP;
  if (typeof eur === "number" && typeof gbp === "number" && eur > 0 && gbp > 0) {
    return { rates: { USD: 1, EUR: eur, GBP: gbp, SYP: FALLBACK_SYP_PER_USD }, fxSource: "frankfurter.dev" };
  }

  const er = await fetchJson<ErApiResponse>("https://open.er-api.com/v6/latest/USD");
  const eur2 = er?.rates?.EUR;
  const gbp2 = er?.rates?.GBP;
  if (typeof eur2 === "number" && typeof gbp2 === "number" && eur2 > 0 && gbp2 > 0) {
    return { rates: { USD: 1, EUR: eur2, GBP: gbp2, SYP: FALLBACK_SYP_PER_USD }, fxSource: "open.er-api.com" };
  }
  return null;
}

/* ----------------------------- snapshots ---------------------------- */

async function referenceClose(metal: MetalSymbol): Promise<number | null> {
  const now = Date.now();
  // Preferred: the snapshot closest to 24h ago (accepted window 18h..60h).
  const dayAgo = await db.goldPriceSnapshot.findFirst({
    where: { metal, fetchedAt: { lte: new Date(now - 18 * 3_600_000) } },
    orderBy: { fetchedAt: "desc" },
  });
  if (dayAgo && now - dayAgo.fetchedAt.getTime() <= 60 * 3_600_000) {
    return dayAgo.usdPerOunce;
  }
  // Otherwise compare against the oldest snapshot we have (min. 5 min old).
  const oldest = await db.goldPriceSnapshot.findFirst({
    where: { metal, fetchedAt: { lte: new Date(now - 5 * 60_000) } },
    orderBy: { fetchedAt: "asc" },
  });
  return oldest?.usdPerOunce ?? null;
}

async function latestSnapshot(
  metal: MetalSymbol,
): Promise<{ usdPerOunce: number; fetchedAt: Date } | null> {
  const snap = await db.goldPriceSnapshot.findFirst({
    where: { metal },
    orderBy: { fetchedAt: "desc" },
  });
  return snap ? { usdPerOunce: snap.usdPerOunce, fetchedAt: snap.fetchedAt } : null;
}

async function persistSnapshots(
  gold: MetalQuoteDTO,
  silver: MetalQuoteDTO,
  source: string,
  fetchedAt: Date,
): Promise<void> {
  const now = Date.now();
  if (now - lastSnapshotWriteAt < SNAPSHOT_WRITE_INTERVAL_MS) return;
  lastSnapshotWriteAt = now;
  try {
    await db.goldPriceSnapshot.createMany({
      data: [
        { metal: "XAU", usdPerOunce: gold.usdPerOunce, source, fetchedAt },
        { metal: "XAG", usdPerOunce: silver.usdPerOunce, source, fetchedAt },
      ],
    });
    await db.goldPriceSnapshot.deleteMany({
      where: { fetchedAt: { lt: new Date(now - SNAPSHOT_RETENTION_MS) } },
    });
  } catch (error) {
    // Snapshots are an enhancement - never fail the request over them.
    console.error("gold-price: snapshot persistence failed", error);
  }
}

/* ------------------------------ handler ----------------------------- */

export async function GET(_req: NextRequest) {
  if (cache && Date.now() < cache.expiresAt) {
    return NextResponse.json(cache.data);
  }

  let quotes: { gold: MetalQuoteDTO; silver: MetalQuoteDTO } | null = null;
  let source = "";
  let fetchedAt = new Date().toISOString();
  let stale = false;

  // 1) goldprice.org - includes the official 24h change values.
  try {
    quotes = await fetchGoldpriceOrg();
    if (quotes) source = "goldprice.org";
  } catch (error) {
    console.error("gold-price: goldprice.org step failed", error);
  }

  // 2) gold-api.com - live spot; 24h change from Yahoo futures closes or DB history.
  if (!quotes) {
    try {
      const fromApi = await fetchGoldApi();
      if (fromApi) {
        // 24h reference priority - gold: Binance PAXG (real 24h change) ->
        // Yahoo futures close (spot-calibrated) -> DB snapshot history.
        // Silver: Yahoo futures close -> DB snapshot history.
        let refGold: number | null = null;
        let refSilver: number | null = null;

        const paxgPct = await fetchPaxgChangePercent();
        if (paxgPct !== null) {
          // prev = now / (1 + pct/100)  =>  relative 24h change on spot basis
          refGold = round(fromApi.gold / (1 + paxgPct / 100), 4);
        }

        if (refGold === null || refSilver === null) {
          const yahoo = await fetchYahooRefs();
          if (refGold === null && yahoo.XAU) {
            // Calibrate the futures close onto the spot basis.
            refGold = round(yahoo.XAU.prev + (fromApi.gold - yahoo.XAU.now), 4);
          }
          if (refSilver === null && yahoo.XAG) {
            refSilver = round(yahoo.XAG.prev + (fromApi.silver - yahoo.XAG.now), 4);
          }
        }
        if (refGold === null) refGold = await referenceClose("XAU");
        if (refSilver === null) refSilver = await referenceClose("XAG");
        quotes = {
          gold: buildQuote(fromApi.gold, refGold),
          silver: buildQuote(fromApi.silver, refSilver),
        };
        source = "gold-api.com";
        fetchedAt = fromApi.fetchedAt;
      }
    } catch (error) {
      console.error("gold-price: gold-api.com step failed", error);
    }
  }

  // 3) stale DB snapshots.
  if (!quotes) {
    try {
      const [lastGold, lastSilver] = await Promise.all([
        latestSnapshot("XAU"),
        latestSnapshot("XAG"),
      ]);
      if (lastGold && lastSilver) {
        const [refGold, refSilver] = await Promise.all([
          referenceClose("XAU"),
          referenceClose("XAG"),
        ]);
        quotes = {
          gold: buildQuote(lastGold.usdPerOunce, refGold),
          silver: buildQuote(lastSilver.usdPerOunce, refSilver),
        };
        source = "snapshot-cache";
        fetchedAt = lastGold.fetchedAt.toISOString();
        stale = true;
      }
    } catch (error) {
      console.error("gold-price: snapshot step failed", error);
    }
  }

  // 4) built-in constants.
  if (!quotes) {
    quotes = {
      gold: buildQuote(FALLBACK_QUOTES.XAU, null),
      silver: buildQuote(FALLBACK_QUOTES.XAG, null),
    };
    source = "builtin-fallback";
    stale = true;
  }

  // FX rates (EUR/GBP via frankfurter, SYP via open.er-api) - in parallel.
  let rates = FALLBACK_RATES;
  let fxSource = "fallback";
  let sypPerUsd = FALLBACK_SYP_PER_USD;
  let sypStale = true;
  try {
    const [fx, syp] = await Promise.all([fetchRates(), fetchSypPerUsd()]);
    if (fx) {
      rates = fx.rates;
      fxSource = fx.fxSource;
    }
    sypPerUsd = syp.sypPerUsd;
    sypStale = syp.sypStale;
    // One source of truth for SYP: the live rate from open.er-api, else the
    // built-in market fallback. Otherwise `rates.SYP` and `sypPerUsd` disagree
    // and the UI shows two different lira prices.
    rates = { ...rates, SYP: sypPerUsd };
  } catch (error) {
    console.error("gold-price: fx step failed", error);
  }

  const data: GoldPriceDTO = {
    gold: quotes.gold,
    silver: quotes.silver,
    rates,
    sypPerUsd,
    sypStale,
    source,
    fxSource,
    fetchedAt,
    stale,
  };

  if (!stale) {
    await persistSnapshots(quotes.gold, quotes.silver, source, new Date(fetchedAt));
  }

  cache = { data, expiresAt: Date.now() + CACHE_TTL_MS };
  return NextResponse.json(data);
}
