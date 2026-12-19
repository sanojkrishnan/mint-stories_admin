import type { DailyAudience, Overview } from './analytics';

const dayLength = 86400000;

// Format elapsed time without hiding short sessions behind rounded hours.
export function duration(seconds: number) {
  if (!Number.isFinite(seconds)) return '—';
  if (seconds > 0 && seconds < 1) return '<1s';
  const rounded = Math.round(seconds);
  const hours = Math.floor(rounded / 3600);
  const minutes = Math.floor(rounded % 3600 / 60);
  const rest = rounded % 60;
  return [hours && hours.toLocaleString() + 'h', minutes && minutes + 'm', rest && rest + 's']
    .filter(Boolean).join(' ') || '0s';
}

// Preserve the difference between a missing baseline and a measured zero.
export function percentage(value: number | null) {
  if (value == null || !Number.isFinite(value)) return '—';
  if (value > 0 && value < 0.0005) return '<0.1%';
  if (value < 1 && value > 0.9995) return '>99.9%';
  return (value * 100).toFixed(1) + '%';
}

// Keep missing dates on the time axis so gaps cannot look like zero activity.
export function calendar(report: Overview) {
  const lookup = new Map(report.daily.map(row => [row.day.slice(0, 10), row]));
  const dates: { date: string; row?: DailyAudience }[] = [];
  for (let time = Date.parse(report.from); time < Date.parse(report.to); time += dayLength) {
    const date = new Date(time).toISOString().slice(0, 10);
    dates.push({ date, row: lookup.get(date) });
  }
  return dates;
}

// Round the chart ceiling up to a readable multiple, with whole-number count ticks.
export function axis(max: number) {
  const magnitude = 10 ** Math.floor(Math.log10(Math.max(1, max / 4)));
  const step = Math.ceil(max / 4 / magnitude) * magnitude || 1;
  return Array.from({ length: 5 }, (_, index) => index * step);
}
