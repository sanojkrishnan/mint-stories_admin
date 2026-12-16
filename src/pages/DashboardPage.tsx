import { Link, useParams } from 'react-router-dom';
import { SeriesReport } from '../components/SeriesReport';
import { useState, type FormEvent } from 'react';
import { PageHeading } from '../components/ui/PageHeading';
import { AudienceSummary } from '../components/AudienceSummary';
import { AnalyticsTable } from '../components/AnalyticsTable';
import { useAnalytics, type AudienceRow, type Overview } from '../services/analytics';

const dayMilliseconds = 86400000;

// Format UTC dates for the native date inputs.
function utcDate(milliseconds: number) {
  return new Date(milliseconds).toISOString().slice(0, 10);
}

// Translate the inclusive end date to the API's exclusive upper bound.
function reportRange(from: string, through: string) {
  return new URLSearchParams({ from, to: utcDate(Date.parse(through) + dayMilliseconds) }).toString();
}

// Keep page positions and series selection scoped to the applied dates.
function DashboardReports({ range }: { range: string }) {
  const [series, setSeries] = useState<AudienceRow>();
  const overview = useAnalytics<Overview>('overview', range);
  if (!overview) return <p role="status">Loading dashboard…</p>;
  if (!overview.data) return <p role="alert">{overview.error}</p>;
  if (!overview.data.daily.length) return <p role="status">No daily reports available for this range.</p>;

  return (
    <div className="space-y-6">
      <AudienceSummary overview={overview.data} />
      <div className="grid gap-6 xl:grid-cols-2">
        <AnalyticsTable title="Series" path="dramas" range={range} selected={series?.id} onSelect={setSeries} />
        <AnalyticsTable title="Categories" path="categories" range={range} />
      </div>
      {series && (
        <AnalyticsTable key={series.id} title={'Episode funnel · ' + series.name}
          path={'dramas/' + series.id + '/funnel'} range={range} />
      )}
    </div>
  );
}

// Default to the last seven complete UTC days.
export function DashboardPage() {
  const { dramaId } = useParams();
  const [now] = useState(Date.now);
  const from = utcDate(now - 7 * dayMilliseconds);
  const through = utcDate(now - dayMilliseconds);
  const [range, setRange] = useState(reportRange(from, through));
  const [revision, setRevision] = useState(0);
  const [error, setError] = useState('');

  // Apply both dates together and allow refreshes for unchanged filters.
  function applyDates(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    const first = String(values.get('from'));
    const last = String(values.get('through'));
    if (first > last || Date.parse(last) - Date.parse(first) >= 366 * dayMilliseconds) {
      setError('Choose dates in order, up to 366 days.');
      return;
    }
    setError('');
    setRange(reportRange(first, last));
    setRevision(revision + 1);
  }

  return (
    <>
      <PageHeading title={dramaId ? 'Series analytics' : 'Viewing analytics'}
        action={dramaId && <Link className="secondary" to="/dramas">Back to dramas</Link>}
        description="Daily active users are distinct viewers with a qualified view. Viewer-days add these daily counts across the selected dates." />
      <form className="mb-6 flex flex-wrap items-end gap-4 text-sm font-semibold" onSubmit={applyDates}>
        <label>From (UTC)
          <input className="control mt-1" type="date" name="from" defaultValue={from} max={utcDate(now)} required />
        </label>
        <label>Through (UTC)
          <input className="control mt-1" type="date" name="through" defaultValue={through} max={utcDate(now)} required />
        </label>
        <button className="rounded-xl bg-primary px-5 py-3 font-semibold text-white" type="submit">Apply dates</button>
        {error && <p role="alert">{error}</p>}
      </form>
      {dramaId
        ? <SeriesReport key={dramaId + revision} dramaId={dramaId} range={range} />
        : <DashboardReports key={revision} range={range} />}
    </>
  );
}
