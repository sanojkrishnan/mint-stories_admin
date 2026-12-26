import { ReadError, SectionBoundary } from './ui/SectionBoundary';
import { useAnalytics, type Overview } from '../services/analytics';
import { AnalyticsTable } from './AnalyticsTable';
import { AudienceSummary } from './AudienceSummary';

interface Revenue {
  currency: string;
  days: number;
  totalMinor: number;
  freeMinor: number;
  paidMinor: number;
}

interface SeriesSummary extends Overview {
  revenue: Revenue[] | null;
  title: string;
  comments: number;
  likes: number;
  favorites: number;
  shares: number;
  freeViewerDays: number | null;
  paidViewerDays: number | null;
  unknownViewerDays: number | null;
}

// Keep missing values distinct from measured zero counts.
function metric(label: string, value: number | string | null) {
  return (
    <div className="rounded-xl bg-ink/5 p-4">
      <dt className="text-sm text-ink/70">{label}</dt>
      <dd className="mt-1 text-lg font-bold tabular-nums">{value?.toLocaleString() ?? 'Unavailable'}</dd>
    </div>
  );
}

// Format minor units using each currency's standard decimal precision.
function revenueBreakdown(row: Revenue) {
  const formatter = new Intl.NumberFormat(row.currency === 'INR' ? 'en-IN' : 'en-US', { style: 'currency', currency: row.currency });
  const scale = 10 ** (formatter.resolvedOptions().maximumFractionDigits ?? 2);
  return (
    <div key={row.currency}>
      <p className="mb-2 text-sm font-semibold">{row.currency} · Verified net revenue · {row.days} {row.days === 1 ? 'reported day' : 'reported days'}</p>
      <dl className="grid gap-3 sm:grid-cols-3">
        {metric('Total revenue', formatter.format(row.totalMinor / scale))}
        {metric('Free viewer revenue', formatter.format(row.freeMinor / scale))}
        {metric('Paid viewer revenue', formatter.format(row.paidMinor / scale))}
      </dl>
    </div>
  );
}

// Display selected-period performance separately from current engagement.
export function SeriesReport({ dramaId, range }: { dramaId: string; range: string }) {
  const path = 'dramas/' + encodeURIComponent(dramaId);
  const report = useAnalytics<SeriesSummary>(path + '/summary', range);
  if (!report) return <p role="status">Loading series report…</p>;
  const data = report.data;
  if (!data) return <ReadError message={report.error} retry={report.retry} />;

  return (
    <div className="space-y-5">
      <h2 className="text-2xl font-bold wrap-anywhere">{data.title}</h2>
      {data.daily.length > 0 ? <>
        <SectionBoundary label="this report"><AudienceSummary overview={data} /></SectionBoundary>
        <SectionBoundary label="this report"><AnalyticsTable title="Episode performance" path={path + '/funnel'} range={range} /></SectionBoundary>
      </> : <p role="status" className="rounded-xl bg-primary/10 p-4">
        No daily snapshots for these dates. Try another date range.
      </p>}
      <section className="space-y-3">
        <h3 className="text-lg font-bold">Audience and revenue</h3>
        <dl className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {metric('Non-VIP viewer-days', data.freeViewerDays)}
          {metric('VIP viewer-days', data.paidViewerDays)}
          {metric('Unknown viewer-days', data.unknownViewerDays)}
        </dl>
        <p className="text-sm text-ink/70">Each viewer counts once per UTC day. A qualified VIP session puts that viewer in VIP for the day. Older records may lack membership data. Coin spending is separate from VIP status.</p>
        {data.revenue === null ? <p>Revenue is visible to super admins only.</p>
          : data.revenue.length ? data.revenue.map(revenueBreakdown)
          : <p>No verified revenue records for these dates. Total, free and paid revenue are unavailable.</p>}
      </section>
      <section className="space-y-3">
        <h3 className="text-lg font-bold">Current engagement</h3>
        <p className="text-sm text-ink/70">Saves, likes and comments are current totals. Shares cover the last seven days. The date filter does not affect these counts.</p>
        <dl className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {metric('Series saves', data.favorites)}
          {metric('Shares (7 days)', data.shares)}
          {metric('Episode likes', data.likes)}
          {metric('Comments', data.comments)}
        </dl>
      </section>
    </div>
  );
}
