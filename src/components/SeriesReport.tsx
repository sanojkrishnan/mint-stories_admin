import { percentage, useAnalytics, type Overview } from '../services/analytics';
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
  starts: number;
  completions: number;
  comments: number;
  likes: number;
  favorites: number;
  freeViewerDays: number | null;
  paidViewerDays: number | null;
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
  const formatter = new Intl.NumberFormat(undefined, { style: 'currency', currency: row.currency });
  const scale = 10 ** (formatter.resolvedOptions().maximumFractionDigits ?? 2);
  return (
    <div key={row.currency}>
      <p className="mb-2 text-sm font-semibold">{row.currency} ? Verified net revenue for {row.days} reported days</p>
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
  if (!data) return <p role="alert">{report.error}</p>;

  return (
    <div className="space-y-5">
      <h2 className="text-2xl font-bold wrap-anywhere">{data.title}</h2>
      {data.daily.length > 0 ? <>
        <AudienceSummary overview={data} />
        <h3 className="text-lg font-bold">Playback performance</h3>
        <dl className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {metric('Starts', data.starts)}
          {metric('Qualified views per start', percentage(data.starts ? data.views / data.starts : null))}
          {metric('Completed views', data.completions)}
          {metric('Average time per view', data.views ? Math.round(data.watchSeconds / data.views) + ' sec' : null)}
        </dl>
        <AnalyticsTable title="Episode performance" path={path + '/funnel'} range={range} />
      </> : <p role="status" className="rounded-xl bg-primary/10 p-4">
        No daily snapshots for these dates. Try another date range.
      </p>}
      <section className="space-y-3">
        <h3 className="text-lg font-bold">Audience and revenue</h3>
        <dl className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {metric('Free viewer-days', data.freeViewerDays)}
          {metric('Paid viewer-days', data.paidViewerDays)}
        </dl>
        <p className="text-sm text-ink/70">All playback is free. Both guests and registered viewers count as free viewers.</p>
        {data.revenue === null ? <p>Revenue is visible to super admins only.</p>
          : data.revenue.length ? data.revenue.map(revenueBreakdown)
          : <p>No verified revenue records for these dates. Total, free and paid revenue are unavailable.</p>}
      </section>
      <section className="space-y-3">
        <h3 className="text-lg font-bold">Current engagement</h3>
        <p className="text-sm text-ink/70">These totals include all dates.</p>
        <dl className="grid gap-3 sm:grid-cols-3">
          {metric('Series favorites', data.favorites)}
          {metric('Episode likes', data.likes)}
          {metric('Comments', data.comments)}
        </dl>
      </section>
    </div>
  );
}
