/** Open-market USD→PKR sell rate (Pakistan), 13 Dec 2026 ≈ 279. */
export const USD_TO_PKR_RATE = Number(process.env.USD_TO_PKR_RATE) || 279;

export const usdToPkr = (amountUsd, rate = USD_TO_PKR_RATE) =>
    Math.round((Number(amountUsd) || 0) * rate);

export const pkrToUsd = (amountPkr, rate = USD_TO_PKR_RATE) => {
    const value = Number(amountPkr) || 0;
    if (!rate) return 0;
    return Number((value / rate).toFixed(2));
};

/**
 * Stripe Checkout expects a major-unit amount in the charge currency.
 * Plans are stored/displayed in PKR; convert to USD for Stripe.
 */
export const pkrToStripeUsdCents = (amountPkr, rate = USD_TO_PKR_RATE) => {
    const usd = pkrToUsd(amountPkr, rate);
    return Math.round(usd * 100);
};
