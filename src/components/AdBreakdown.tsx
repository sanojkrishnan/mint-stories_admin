import { ReadError } from './ui/SectionBoundary';
import { useState, type FormEvent } from 'react';
import { apiRequest } from '../services/apiClient';
import { useAnalytics } from '../services/analytics';
import { money, rangeDays, type AdRow } from '../services/earnings';

type Props = { range: string; revision: number; refresh: () => void };
type Target = { episodeId: string | null; label: string };

// Preserve the selected series and page across report updates.
export function AdBreakdown({ range, revision, refresh }: Props) {
  const [series, setSeries] = useState<AdRow>();
  const [page, setPage] = useState(1);
  const [episodePage, setEpisodePage] = useState(1);
  const [target, setTarget] = useState<Target>();
  const [saved, setSaved] = useState('');
  const current = series ? episodePage : page;
  const change = series ? setEpisodePage : setPage;
  const query = range + (series ? '&dramaId=' + series._id : '');

  // Return to the episode list after the server has confirmed the entry.
  function complete(day: string) {
    setSaved('Saved ' + target?.label + ' for ' + day + ' UTC.');
    setTarget(undefined);
    refresh();
  }

  return <section className="space-y-4 rounded-2xl border border-ink/10 p-5">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h2 className="text-lg font-bold">{series ? 'Episode ads / ' + series.title : 'Ad revenue by series'}</h2>
      {!target && (series ? <button className="secondary" onClick={() => setSeries(undefined)}>All series</button> :
        <button className="secondary" onClick={() => setTarget({ episodeId: null, label: 'Other ads' })}>Record other ads</button>)}
    </div>
    <p className="text-sm text-ink/70">Days count dates with at least one entry. Revenue includes only the amounts entered. Select a series to review episodes or enter reconciled ad totals.</p>
    {saved && !target && <p role="status" className="font-semibold text-primary">{saved}</p>}
    {target ? <AdEntry target={target} range={range} cancel={() => setTarget(undefined)} complete={complete} /> :
      <AdTable key={revision} query={query} page={current} change={change} select={row => {
        setSaved('');
        if (series) setTarget({ episodeId: row._id, label: series.title + ' / Episode ' + row.episodeNumber });
        else { setSeries(row); setEpisodePage(1); }
      }} />}
  </section>;
}

// Display confirmed zero earnings separately from missing reports.
function AdTable({ query, page, change, select }: {
  query: string; page: number; change: (page: number) => void; select: (row: AdRow) => void;
}) {
  const report = useAnalytics<{ items: AdRow[]; total: number }>('earnings/ads', query, page);
  if (!report) return <p role="status">Loading ad reports...</p>;
  if (!report.data) return <ReadError message={report.error} retry={report.retry} />;
  const { items, total } = report.data;
  if (!total) return <p>No catalogue entries yet.</p>;
  const pages = Math.ceil(total / 10);
  return <>
    <div className="overflow-x-auto">
      <table className="w-full whitespace-nowrap text-right text-sm">
        <thead><tr className="text-ink/70"><th className="py-3 text-left">Title</th><th>Reported days</th>
          <th className="px-5">Impressions</th><th className="pr-5" title="Revenue per 1,000 impressions">eCPM</th><th>Ad revenue</th><th className="pl-5">Details</th></tr></thead>
        <tbody>{items.map(row => <tr key={row._id} className="border-t border-ink/10">
          <th className="py-4 pr-6 text-left font-semibold">{row.episodeNumber && 'Ep. ' + row.episodeNumber + ' '}{row.title}</th>
          <td>{row.days} / {rangeDays(query)}</td><td className="px-5">{row.impressions?.toLocaleString() ?? 'Unavailable'}</td>
          <td className="pr-5">{money(row.impressions && row.amountMinor !== null ? row.amountMinor * 1000 / row.impressions : null)}</td>
          <td>{money(row.amountMinor)}</td>
          <td className="pl-5"><button className="font-semibold text-primary" onClick={() => select(row)}>
            {row.episodeNumber ? 'Record day' : 'Episodes'}</button></td>
        </tr>)}</tbody>
      </table>
    </div>
    {pages > 1 && <div className="flex items-center justify-end gap-4 text-sm">
      <button className="secondary" disabled={page === 1} onClick={() => change(page - 1)}>Previous</button>
      {page} / {pages}
      <button className="secondary" disabled={page >= pages} onClick={() => change(page + 1)}>Next</button>
    </div>}
  </>;
}

// Reconcile a daily provider statement without estimating income from ad rewards.
function AdEntry({ target, range, cancel, complete }: {
  target: Target; range: string; cancel: () => void; complete: (day: string) => void;
}) {
  const dates = new URLSearchParams(range);
  const through = new Date(Date.parse(dates.get('to')!) - 86400000).toISOString().slice(0, 10);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  // Send integer rupee subunits and keep the form open if the save fails.
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const day = String(fields.get('day'));
    const amountMinor = Math.round(Number(fields.get('amount')) * 100);
    const impressions = Number(fields.get('impressions'));
    if (!window.confirm('Save ' + money(amountMinor) + ' for ' + target.label + ' on ' + day + '? This replaces any total for that day.')) return;
    setBusy(true);
    try {
      await apiRequest('/admin/analytics/earnings/ads', { method: 'PUT',
        body: JSON.stringify({ episodeId: target.episodeId, day, amountMinor, impressions }) });
      complete(day);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Save failed.');
      setBusy(false);
    }
  }

  return <form onSubmit={save} className="rounded-xl bg-primary/5 p-5 text-sm">
    <h3 className="mb-4 font-bold">{target.label}</h3>
    <fieldset disabled={busy} className="flex flex-wrap items-end gap-4">
      <label>UTC day<input className="control mt-1" type="date" name="day" defaultValue={through}
        min={dates.get('from')!} max={through} required /></label>
      <label>Ad revenue (INR)<input className="control mt-1" type="number" step="0.01" name="amount" required /></label>
      <label>Impressions<input className="control mt-1" type="number" min="0" step="1" name="impressions" required /></label>
      <button className="rounded-xl bg-primary px-4 py-3 text-white">{busy ? 'Saving...' : 'Save daily total'}</button>
      <button type="button" className="secondary" onClick={cancel}>Cancel</button>
    </fieldset>
    {error && <p role="alert">{error}</p>}
  </form>;
}
