const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 2, maximumFractionDigits: 2 });
const usdWhole = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });

/** $1,234.50 below $10,000 a month; whole dollars above that, where cents are noise. */
export function formatMoney(value: number): string {
  return Math.abs(value) >= 10_000 ? usdWhole.format(value) : usd.format(value);
}

export function formatPercent(share: number): string {
  return `${Math.round(share * 100)}%`;
}
