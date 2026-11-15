import type { Currency } from "./types";

/**
 * Static FX rates relative to EUR (approximate, for demo purposes).
 * 1 EUR = 1.09 USD = 0.85 GBP
 *
 * EUR is the internal base currency for price conversion (seed listings are
 * priced in EUR) but is NOT user-selectable anymore - it was removed from
 * the header. Users can display prices in USD or GBP.
 */
export const CURRENCY_RATES: Record<Currency, number> = {
  EUR: 1,
  USD: 1.09,
  GBP: 0.85,
};

/** Currencies the user can pick (EUR is internal base only). */
export const CURRENCIES: Currency[] = ["USD", "GBP"];

export const CURRENCY_SYMBOLS: Record<Currency, string> = {
  EUR: "€",
  USD: "$",
  GBP: "£",
};

export function convertPrice(
  amount: number,
  from: Currency,
  to: Currency,
): number {
  if (from === to) return amount;
  const inEur = amount / CURRENCY_RATES[from];
  return inEur * CURRENCY_RATES[to];
}

export function formatPrice(amount: number, currency: Currency): string {
  const rounded = Math.round(amount * 100) / 100;
  const isRound = Number.isInteger(rounded);
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    minimumFractionDigits: isRound ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(rounded);
}

/**
 * Format a listing price in the user's preferred display currency.
 * Free / swap listings get a text label instead of a number.
 */
export function displayPrice(
  price: number,
  listingCurrency: Currency,
  priceType: string,
  displayCurrency: Currency,
): string {
  if (priceType === "free") return "Free";
  if (priceType === "swap") return "Swap";
  const converted = convertPrice(price, listingCurrency, displayCurrency);
  return formatPrice(converted, displayCurrency);
}
