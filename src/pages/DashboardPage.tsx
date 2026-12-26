import { ReadError, SectionBoundary } from '../components/ui/SectionBoundary';
import { EarningsReport } from '../components/EarningsReport';
import { useAppSelector } from '../app/hooks';
import { Navigate, Link, useParams } from 'react-router-dom';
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
  return (
    <div className="space-y-6">
      <SectionBoundary label="viewing summary">
        {!overview ? <p role="status">Loading dashboard...</p>
          : !overview.data ? <ReadError message={overview.error} retry={overview.retry} />
          : overview.data.daily.length ? <AudienceSummary overview={overview.data} />
          : <p role="status">No daily reports available for this range.</p>}
      </SectionBoundary>
      <div className="grid gap-6 xl:grid-cols-2">
        <SectionBoundary label="series rankings"><AnalyticsTable title="Series by qualified views" path="dramas" range={range} selected={series?.id} onSelect={setSeries} /></SectionBoundary>
        <SectionBoundary label="category rankings"><AnalyticsTable title="Categories by qualified views" path="categories" range={range} /></SectionBoundary>
      </div>
      {series && (
        <SectionBoundary label="this report"><AnalyticsTable key={series.id} title={'Episode funnel · ' + series.name}
          path={'dramas/' + series.id + '/funnel'} range={range} /></SectionBoundary>
      )}
    </div>
  );
}

// Default to the seven UTC days including today.
export function DashboardPage({ earnings = false }: { earnings?: boolean }) {
  const role = useAppSelector(state => state.auth.session?.admin.role);
  const { dramaId } = useParams();
  const [now] = useState(Date.now);
  const from = utcDate(now - 6 * dayMilliseconds);
  const through = utcDate(now);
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

  if (earnings && role !== 'super_admin') return <Navigate to="/" replace />;

  return (
    <>
      <PageHeading title={earnings ? 'Earnings' : dramaId ? 'Series analytics' : 'Viewing analytics'}
        action={dramaId && <Link className="secondary" to="/dramas">Back to dramas</Link>}
        description={earnings ? 'Store purchases and reconciled ad revenue. Both dates are inclusive and use UTC.'
          : 'Compare viewing activity by day, series and category. Dates include both endpoints and use UTC.'} />
      <form className="mb-6 flex flex-wrap items-end gap-4 text-sm font-semibold" onSubmit={applyDates}>
        <label>From
          <input className="control mt-1" type="date" name="from" defaultValue={from} max={utcDate(now)} required />
        </label>
        <label>Through
          <input className="control mt-1" type="date" name="through" defaultValue={through} max={utcDate(now)} required />
        </label>
        <button className="rounded-xl bg-primary px-5 py-3 font-semibold text-white" type="submit">Apply dates</button>
        {error && <p role="alert">{error}</p>}
      </form>
      {earnings ? <EarningsReport key={revision} range={range} /> : dramaId
        ? <SeriesReport key={dramaId + revision} dramaId={dramaId} range={range} />
        : <DashboardReports key={revision} range={range} />}
    </>
  );
}
