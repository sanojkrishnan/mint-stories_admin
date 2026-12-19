import type { Overview } from '../services/analytics';
import { duration, percentage } from '../services/reportValues';
import { DailyChart } from './DailyChart';

const icons = {
  views: 'M2 12Q12 -3 22 12Q12 27 2 12ZM15 12a3 3 0 1 1-6 0a3 3 0 1 1 6 0',
  viewers: 'M15 8a4 4 0 1 1-8 0a4 4 0 1 1 8 0M3 21a8 7 0 0 1 16 0M18 5q5 3 0 6M20 15q2 1 2 5',
  time: 'M22 12a10 10 0 1 1-20 0a10 10 0 1 1 20 0M12 6v6l4 2',
  complete: 'M22 12a10 10 0 1 1-20 0a10 10 0 1 1 20 0M7 12l3 3 7-7',
};

// Pair each figure with its unit, denominator or counting rule.
function metric(icon: keyof typeof icons, title: string, value: string, detail: string) {
  return <div className="rounded-2xl border border-ink/10 bg-white p-4 shadow-sm">
    <dt className="flex items-center gap-2 text-sm font-semibold">
      <span className="rounded-lg bg-primary/10 p-2">
        <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden fill="none"
          stroke="var(--color-primary)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d={icons[icon]} />
        </svg>
      </span>{title}
    </dt>
    <dd className="mt-3 text-2xl font-bold tracking-tight tabular-nums">{value}</dd>
    <dd className="mt-1 text-xs leading-5 text-ink/75">{detail}</dd>
  </div>;
}

// Scale all three playback stages against the number of playback sessions.
function PlaybackStages({ overview }: { overview: Overview }) {
  const stages = [
    ['Playback starts', overview.starts],
    ['Qualified views', overview.views],
    ['Completed views', overview.completions],
  ] as const;
  return <section className="rounded-2xl border border-ink/10 bg-ink/[0.02] p-5">
    <h2 className="text-lg font-bold">Playback progress</h2>
    <p className="mb-5 text-sm text-ink/70">Share of all starts</p>
    {stages.map(([label, count]) => <div key={label} className="mb-5">
      <div className="flex flex-wrap justify-between gap-1 text-sm">
        <span>{label}</span>
        <strong className="tabular-nums">{count.toLocaleString()} · {percentage(overview.starts ? count / overview.starts : null)}</strong>
      </div>
      <div className="mt-2 h-3 overflow-hidden rounded-full bg-ink/10">
        <div className="h-full rounded-full bg-primary" style={{ width: (overview.starts ? count / overview.starts * 100 : 0) + '%' }} />
      </div>
    </div>)}
    <p className="text-xs leading-5 text-ink/75">A view counts after 10 seconds or 80% of a short episode, whichever comes first. Completion requires watching 90% of distinct footage in a session.</p>
  </section>;
}

// Keep gaps visible and calculate averages only across days that have reports.
export function AudienceSummary({ overview }: { overview: Overview }) {
  const { daily, views, completions, missingDays, viewerDays, watchSeconds } = overview;
  const average = viewerDays / daily.length;
  const format = new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', day: 'numeric', month: 'short', year: 'numeric' });
  const through = new Date(Date.parse(overview.to) - 86400000);
  return <>
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h2 className="text-sm font-bold">{format.format(new Date(overview.from))} – {format.format(through)} UTC</h2>
      <span className="text-xs text-ink/75">{daily.some(row => row.provisional)
        ? 'Provisional figures may change as viewing continues.' : 'All reported days are final.'}</span>
    </div>
    {!!missingDays.length && <p role="status" className="rounded-xl bg-primary/10 p-4 text-sm">
      Reports cover {daily.length} of {daily.length + missingDays.length} days. Missing days are excluded from totals and averages.
    </p>}
    <dl className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {metric('views', 'Qualified views', views.toLocaleString(), overview.starts.toLocaleString() + ' playback starts')}
      {metric('viewers', 'Avg. daily viewers', average > 0 && average < 0.01 ? '<0.01' : average.toLocaleString(undefined, { maximumFractionDigits: 2 }),
        'Distinct viewers per reported day')}
      {metric('time', 'Watch time', duration(watchSeconds), views ? duration(watchSeconds / views) + ' per qualified view' : 'No qualified views')}
      {metric('complete', 'Completion rate', percentage(overview.completionRate),
        completions.toLocaleString() + ' of ' + views.toLocaleString() + ' qualified views')}
    </dl>
    <div className="grid gap-5 xl:grid-cols-[minmax(0,2fr)_minmax(18rem,1fr)]">
      <DailyChart overview={overview} />
      <PlaybackStages overview={overview} />
    </div>
  </>;
}
