export type Sale = {
  _id: { product: string; currency: string | null };
  orders: number;
  coins: number;
  amountMinor: number;
};

export type Earnings = {
  buyers: { total: number; coins: number; vip: number } | null;
  sales: Sale[];
  products: { id: string; name: string; price: number; coins?: number }[];
  activeVip: number;
  purchaseAccounts: number;
  ads: { _id: boolean; amountMinor: number; impressions: number; days: string[] }[];
};

export type AdRow = {
  _id: string;
  title?: string;
  episodeNumber?: number;
  days: number;
  amountMinor: number | null;
  impressions: number | null;
};

// Count all selected UTC days, including days with no statement.
export function rangeDays(range: string) {
  const dates = new URLSearchParams(range);
  return (Date.parse(dates.get('to')!) - Date.parse(dates.get('from')!)) / 86400000;
}

// Respect currency-specific minor units, including zero-decimal currencies.
export function money(amount: number | null, currency = 'INR') {
  if (amount === null) return 'Unavailable';
  const formatter = new Intl.NumberFormat('en-IN', { style: 'currency', currency });
  return formatter.format(amount / 10 ** (formatter.resolvedOptions().maximumFractionDigits ?? 2));
}

// Combine only like currencies and flag receipts without pricing separately.
export function gross(sales: Sale[]) {
  const totals = new Map<string, number>();
  for (const sale of sales) {
    const currency = sale._id.currency;
    if (currency) totals.set(currency, (totals.get(currency) ?? 0) + sale.amountMinor);
  }
  return Array.from(totals, ([currency, amount]) => money(amount, currency)).sort().join(' / ') || 'Unavailable';
}

// Add order counts across all currencies.
export function orders(sales: Sale[]) {
  return sales.reduce((count, item) => count + item.orders, 0);
}
