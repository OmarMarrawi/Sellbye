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
  // Syrian pound: unofficial market rate, ~122 SYP per USD (~13,300 per EUR).
  SYP: 133,
};

/** Currencies the user can pick (EUR is internal base only). */
export const CURRENCIES: Currency[] = ["SYP", "USD", "EUR"];

export const CURRENCY_SYMBOLS: Record<Currency, string> = {
  EUR: "€",
  USD: "$",
  GBP: "£",
  SYP: "ل.س",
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
  // The Syrian pound has no meaningful cents and a huge numeric range.
  const digits = currency === "SYP" ? 0 : 2;
  const rounded = digits === 0 ? Math.round(amount) : Math.round(amount * 100) / 100;
  if (currency === "SYP") {
    return `${CURRENCY_SYMBOLS.SYP} ${new Intl.NumberFormat("en-US", {
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(rounded)}`;
  }
  const isRound = Number.isInteger(rounded);
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    minimumFractionDigits: isRound ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(rounded);
}

/**
 * A listing's own price in its own currency, using the same SYP convention
 * as `formatPrice` (whole lira, no cents). Used where the listing's currency
 * is the display currency, so a lira price is never formatted as "$".
 */
export function formatOwnPrice(amount: number, currency: Currency): string {
  return formatPrice(amount, currency);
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
  // Same currency: format the stored amount as-is. Converting through EUR
  // and back would round a lira price and lose its own symbol.
  if (listingCurrency === displayCurrency) return formatPrice(price, displayCurrency);
  const converted = convertPrice(price, listingCurrency, displayCurrency);
  return formatPrice(converted, displayCurrency);
}
