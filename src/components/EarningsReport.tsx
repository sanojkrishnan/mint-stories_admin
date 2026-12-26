import { ReadError, SectionBoundary } from './ui/SectionBoundary';
import { useState } from 'react';
import { useAnalytics, percentage } from '../services/analytics';
import { gross, money, orders, rangeDays, type Earnings } from '../services/earnings';
import { AdBreakdown } from './AdBreakdown';

// Reload financial totals after a reconciliation without losing the selected series.
export function EarningsReport({ range }: { range: string }) {
  const [revision, setRevision] = useState(0);
  return <div className="space-y-6 tabular-nums">
    <SectionBoundary label="this report"><StoreSummary key={revision} range={range} /></SectionBoundary>
    <SectionBoundary label="this report"><AdBreakdown range={range} revision={revision} refresh={() => setRevision(value => value + 1)} /></SectionBoundary>
  </div>;
}

// Keep store gross, ad statements and current membership separate.
function StoreSummary({ range }: { range: string }) {
  const report = useAnalytics<Earnings>('earnings', range);
  if (!report) return <p role="status">Loading earnings...</p>;
  if (!report.data) return <ReadError message={report.error} retry={report.retry} />;
  const { buyers, products, sales, ads, activeVip, purchaseAccounts } = report.data;
  const coinSales = sales.filter(item => item.coins > 0);
  const vipSales = sales.filter(item => !item.coins);
  const unpriced = orders(sales.filter(item => !item._id.currency));
  const adTotal = ads.reduce((sum, row) => sum + row.amountMinor, 0);
  const days = new Set(ads.flatMap(row => row.days)).size;
  const impressions = ads.reduce((sum, row) => sum + row.impressions, 0);
  const cards = [
    ['Paying users', buyers?.total.toLocaleString() ?? 'Unavailable', buyers
      ? buyers.coins + ' coin buyers / ' + buyers.vip + ' VIP buyers' : 'No receipts in this period'],
    ['Coin purchase rate', buyers ? percentage(buyers.coins / buyers.total) : 'Unavailable', 'Paying users who bought coins, including VIP buyers'],
    ['Store gross', gross(sales), orders(sales) + ' recorded purchases'],
    ['Ad revenue', money(ads.length ? adTotal : null), days + ' of ' + rangeDays(range) + ' days with reports' + (ads.length ? ' / ' + impressions.toLocaleString() + ' impressions' : '')],
    ['Coin sales', gross(coinSales), coinSales.reduce((sum, row) => sum + row.coins, 0).toLocaleString() + ' Mint Coins sold'],
    ['VIP sales', gross(vipSales), orders(vipSales) + ' passes sold'],
    ['Active VIP users', activeVip.toLocaleString(), 'Current access, including grants'],
    ['Accounts with purchases', purchaseAccounts.toLocaleString(), 'All-time IDs on existing accounts, including legacy and test purchases'],
  ];
  return <>
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {cards.map(([title, value, detail]) => <section key={title} className="rounded-2xl border border-ink/10 p-5">
        <h2 className="text-sm font-semibold text-ink/70">{title}</h2>
        <p className="my-2 break-words text-2xl font-bold tracking-tight">{value}</p>
        <p className="text-xs leading-5 text-ink/70">{detail}</p>
      </section>)}
    </div>
    <section className="rounded-2xl border border-ink/10 p-5">
      <h2 className="text-lg font-bold">Store purchases</h2>
      <p className="my-2 text-sm text-ink/70">Production receipts only, before fees and refunds. Older purchase IDs lack item and price details.
        {unpriced > 0 && ' Missing prices for ' + unpriced + ' purchases. Gross amounts are partial.'}</p>
      <div className="overflow-x-auto">
        <table className="w-full whitespace-nowrap text-right text-sm">
          <thead><tr className="text-ink/70"><th className="py-3 text-left">Product</th><th>Current price</th>
            <th className="px-5">Orders</th><th>Gross sales</th></tr></thead>
          <tbody>{products.map(product => {
            const rows = sales.filter(item => item._id.product === product.id);
            const count = orders(rows);
            return <tr key={product.id} className="border-t border-ink/10">
              <th className="py-3 pr-6 text-left font-semibold">{product.name}</th>
              <td>{money(Math.round(product.price * 100))}</td>
              <td className="px-5"><div className="flex items-center justify-end gap-3">
                <div className="h-2 w-20 overflow-hidden rounded bg-primary/10">
                  <div className="h-full rounded bg-primary" style={{ width: count / Math.max(1, orders(sales)) * 100 + '%' }} />
                </div>{count}</div></td><td>{gross(rows)}</td>
            </tr>;
          })}</tbody>
        </table>
      </div>
    </section>
    <div className="flex flex-wrap gap-6 rounded-xl bg-primary/10 p-4 text-sm font-semibold">
      <span>Episode ads &nbsp; {money(ads.find(row => !row._id)?.amountMinor ?? null)}</span>
      <span>Other ads &nbsp; {money(ads.find(row => row._id)?.amountMinor ?? null)}</span>
      <span>Revenue per 1,000 impressions &nbsp; {money(impressions ? adTotal * 1000 / impressions : null)}</span>
    </div>
  </>;
}
