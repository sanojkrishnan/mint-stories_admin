import { percentage, type DailyAudience, type Overview } from '../services/analytics';

// Display period totals alongside daily counts on a shared linear scale.
export function AudienceSummary({ overview }: { overview: Overview }) {
  let maximum = 1;
  let refreshed = '';
  for (const day of overview.daily) {
    maximum = Math.max(maximum, day.views);
    if (day.refreshedAt > refreshed) refreshed = day.refreshedAt;
  }

  // Present one summary metric.
  function card(label: string, value: string) {
    return (
      <div className="rounded-2xl border border-ink/10 p-5">
        <dt className="text-sm font-medium text-ink/70">{label}</dt>
        <dd className="mt-2 text-2xl font-bold tabular-nums">{value}</dd>
      </div>
    );
  }

  // Label each pair of bars with its UTC date and exact values.
  function plotDay(day: DailyAudience) {
    return (
      <li key={day.day} className="grid grid-cols-[6rem_1fr] items-center gap-3 text-xs tabular-nums">
        <span>{day.day.slice(0, 10)}{day.provisional && ' *'}</span>
        <div>
          <div className="flex items-center gap-2">
            <div className="flex-1">
              <div className="h-2.5 rounded-r bg-primary" style={{ width: day.views / maximum * 100 + '%' }} />
            </div>
            <span className="w-20 text-right"><span className="sr-only">Views </span>{day.views.toLocaleString()}</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex-1">
              <div className="h-2.5 rounded-r bg-ink" style={{ width: day.uniqueViewers / maximum * 100 + '%' }} />
            </div>
            <span className="w-20 text-right">
              <span className="sr-only">Daily active users </span>{day.uniqueViewers.toLocaleString()}
            </span>
          </div>
        </div>
      </li>
    );
  }

  return (
    <>
      {overview.missingDays.length > 0 && (
        <p role="alert" className="rounded-xl bg-primary/10 p-4 text-sm">
          Partial results. {overview.missingDays.length} days have no report and are excluded from totals.
        </p>
      )}
      <dl className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {card('Qualified views', overview.views.toLocaleString())}
        {card('Viewer-days', overview.viewerDays.toLocaleString())}
        {card('Hours watched', (overview.watchSeconds / 3600).toFixed(1))}
        {card('Completion rate', percentage(overview.completionRate))}
      </dl>
      <section className="rounded-2xl border border-ink/10 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-bold">Daily audience</h2>
          <div className="flex items-center gap-2 text-xs font-semibold">
            <span className="size-2 rounded-full bg-primary" />Views
            <span className="ml-3 size-2 rounded-full bg-ink" />Daily active users
          </div>
        </div>
        <ul className="my-5 max-h-96 space-y-3 overflow-y-auto">{overview.daily.map(plotDay)}</ul>
        <p className="text-xs text-ink/70">
          {refreshed && 'Last refresh ' + refreshed.slice(0, 16).replace('T', ' ') + ' UTC · '}
          * Provisional day
        </p>
      </section>
    </>
  );
}
