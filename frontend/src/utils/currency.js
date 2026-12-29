/** Open-market USD→PKR sell rate (Pakistan), 13 Dec 2026 ≈ 279. */
export const USD_TO_PKR_RATE = 279;
export const DISPLAY_CURRENCY = "PKR";

export function usdToPkr(amountUsd, rate = USD_TO_PKR_RATE) {
  const value = Number(amountUsd) || 0;
  return Math.round(value * rate);
}

export function pkrToUsd(amountPkr, rate = USD_TO_PKR_RATE) {
  const value = Number(amountPkr) || 0;
  if (!rate) return 0;
  return Number((value / rate).toFixed(2));
}

/**
 * Normalize a money value for PKR display.
 * Converts only when the source currency is USD.
 */
export function toDisplayPkr(amount, currency = DISPLAY_CURRENCY) {
  const value = Number(amount) || 0;
  const code = String(currency || DISPLAY_CURRENCY).toUpperCase();
  if (code === "USD") return usdToPkr(value);
  return value;
}
