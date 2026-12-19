import { useEffect, useRef, useState } from 'react';
import type { Overview, DailyAudience } from '../services/analytics';
import { axis, calendar, duration, percentage } from '../services/reportValues';

const modes = ['Audience', 'Watch time', 'Completion'] as const;
type Mode = typeof modes[number];
const dateLabel = new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', day: 'numeric', month: 'short' });
const compact = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 });

// Keep keyboard, pointer and touch selections on a valid calendar day.
function constrain(index: number, length: number) {
  return Math.max(0, Math.min(length - 1, index));
}

// Show the exact daily values even when a dense time axis omits some date labels.
function readout(row: DailyAudience | undefined, mode: Mode) {
  if (!row) return 'No report';
  if (mode === 'Watch time') return duration(row.watchSeconds) + ' watched';
  if (mode === 'Completion') return row.views
    ? percentage(row.completions / row.views) + ' completed · ' + row.completions.toLocaleString() + ' of ' + row.views.toLocaleString()
    : 'No qualified views';
  return row.views.toLocaleString() + ' views · ' + row.uniqueViewers.toLocaleString() + ' distinct viewers';
}

// Plot only contiguous reported days, with a shared zero baseline for both audience lines.
export function DailyChart({ overview }: { overview: Overview }) {
  const [mode, setMode] = useState<Mode>('Audience');
  const [index, setIndex] = useState<number>();
  const container = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(560);
  // Match the available width without stretching labels or clipping the vertical scale.
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => setWidth(Math.max(190, Math.floor(entry.contentRect.width))));
    observer.observe(container.current!);
    return () => observer.disconnect();
  }, []);

  const days = calendar(overview);
  const last = days.length - 1;
  const current = constrain(index ?? days.findLastIndex(day => day.row), days.length);
  const selected = days[current];
  const peakTime = Math.max(...overview.daily.map(day => day.watchSeconds));
  const unit = peakTime >= 3600 ? 3600 : peakTime >= 60 ? 60 : 1;
  const labels = mode === 'Audience' ? ['Qualified views', 'Daily viewers'] : mode === 'Completion'
    ? ['Completed / qualified views'] : [unit === 3600 ? 'Hours' : unit === 60 ? 'Minutes' : 'Seconds'];
  const values = days.map(({ row }) => {
    if (!row) return [];
    if (mode === 'Audience') return [row.views, row.uniqueViewers];
    if (mode === 'Watch time') return [row.watchSeconds / unit];
    return row.views ? [100 * row.completions / row.views] : [];
  });
  const ticks = axis(mode === 'Completion' ? 100 : Math.max(0, ...values.flat()));
  const left = 54;
  const span = width - left - 26;
  const steps = Math.min(last, Math.max(1, Math.floor(span / 68)));
  const dates = Array.from({ length: steps + 1 }, (_, i) => Math.round(i * last / (steps || 1)));
  const refreshed = overview.daily.map(day => day.refreshedAt).filter(Boolean).sort().at(-1);

  // Translate mouse and touchscreen coordinates to the nearest date.
  function inspect(event: React.SyntheticEvent<SVGSVGElement> & { clientX: number }) {
    const position = event.clientX - event.currentTarget.getBoundingClientRect().left;
    setIndex(constrain(Math.round((position - left) / span * last), days.length));
  }

  // Center a single day and spread longer periods over equal UTC intervals.
  function x(i: number) {
    return left + span * (last ? i / last : 0.5);
  }

  // Convert each value to the same coordinate system as its tick labels.
  function y(value: number) {
    return 184 - 170 * value / ticks[4];
  }

  // Restart the path after gaps and mark isolated observations.
  function line(label: string, series: number) {
    const color = series ? 'var(--color-ink)' : 'var(--color-primary)';
    const path = values.map((point, i) => point[series] == null ? '' :
      (values[i - 1]?.[series] == null ? 'M' : 'L') + x(i) + ' ' + y(point[series])).join(' ');
    return <g key={label}>
      <path d={path} fill="none" stroke={color} strokeWidth={series ? 2 : 3} strokeDasharray={series ? '5 4' : undefined} />
      {values.map((point, i) => point[series] != null && (i === current || last < 32 ||
        (values[i - 1]?.[series] == null && values[i + 1]?.[series] == null)) &&
        <circle key={i} cx={x(i)} cy={y(point[series])} r={i === current ? 5 - series : 3 - series}
          fill={color} stroke="white" strokeWidth={1} />)}
    </g>;
  }

  return <section className="min-w-0 rounded-2xl border border-ink/10 p-5">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h2 className="text-lg font-bold">Daily trends</h2>
      <div className="flex flex-wrap rounded-xl bg-ink/5 p-1">
        {modes.map(name => <button key={name} aria-pressed={mode === name} onClick={() => setMode(name)}
          className="rounded-lg px-3 py-2 text-xs font-semibold aria-pressed:bg-white aria-pressed:shadow-sm">{name}</button>)}
      </div>
    </div>
    <div className="mt-4 flex flex-wrap gap-4 text-xs">
      {labels.map((label, i) => <span key={label} className="flex items-center gap-2">
        <span className={i ? 'w-5 border-t-2 border-dashed border-ink' : 'w-5 border-t-3 border-primary'} />{label}
      </span>)}
    </div>
    <div ref={container} className="mt-2">
      <svg width="100%" height="218" role="slider" tabIndex={0} aria-label="Inspect daily values in UTC"
        aria-valuemin={1} aria-valuemax={days.length} aria-valuenow={current + 1}
        aria-valuetext={selected.date + ' ' + readout(selected.row, mode)}
        className="cursor-crosshair touch-pan-y text-xs text-ink"
        onKeyDown={event => {
          if (!['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(event.key)) return;
          event.preventDefault();
          setIndex(event.key === 'Home' ? 0 : event.key === 'End' ? last :
            constrain(current + (event.key === 'ArrowRight' ? 1 : -1), days.length));
        }}
        onPointerMove={inspect} onClick={inspect}>
        {ticks.map(tick => <g key={tick}>
          <line x1={left} x2={width - 26} y1={y(tick)} y2={y(tick)} stroke="currentColor" opacity=".13" />
          <text x={left - 8} y={y(tick) + 4} textAnchor="end" fill="currentColor">
            {compact.format(tick)}{mode === 'Completion' ? '%' : ''}
          </text>
        </g>)}
        {dates.map(i => <text key={i} x={x(i)} y={208} textAnchor="middle" fill="currentColor">
          {dateLabel.format(new Date(days[i].date))}
        </text>)}
        <line x1={x(current)} x2={x(current)} y1="12" y2="185" stroke="currentColor" strokeDasharray="3 3" opacity=".5" />
        {labels.map(line)}
      </svg>
    </div>
    <div className="flex flex-wrap justify-between gap-2 rounded-xl bg-primary/10 px-3 py-2 text-sm tabular-nums">
      <span>{selected.date} {selected.row?.provisional && '· Provisional'}</span>
      <strong>{readout(selected.row, mode)}</strong>
    </div>
    <p className="mt-3 text-xs text-ink/70">Hover, tap or use arrow keys to inspect a day.
      {refreshed && ' Updated ' + refreshed.slice(0, 16).replace('T', ' ') + ' UTC.'}</p>
  </section>;
}
