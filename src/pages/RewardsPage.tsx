import { RewardFrequency } from './RewardFrequency';
import { ReadError, SectionBoundary } from '../components/ui/SectionBoundary';
import { LoadingState } from '../components/ui/LoadingState';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { apiRequest } from '../services/apiClient';
import { useAdminSearch } from '../services/useAdminSearch';

type Task = { builtin?: string; _id: string; title: string; kind: string; url?: string; coins: number; active: boolean };
import { RewardSettings, type Settings } from './RewardSettings';
type Dashboard = Settings & { tasks: Task[] };
const button = 'rounded-xl bg-primary px-4 py-2 font-semibold text-white disabled:opacity-50';
const field = 'rounded-xl border border-ink/20 px-3 py-2';

// Manage one-time offers, social queues and store pricing.
export function RewardsPage() {
  const [data, setData] = useState<Dashboard>();
  const [readFailed, setReadFailed] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState<Set<string>>(new Set());
  const { search, setSearch, query } = useAdminSearch();
  const activeQuery = useRef('');
  const pending = useRef<AbortController | null>(null);
  const [loadedQuery, setLoadedQuery] = useState('');
  const searching = loadedQuery !== query;

  // Refresh the current search after a write and discard superseded reads.
  async function readDashboard(committed = false) {
    pending.current?.abort();
    const term = activeQuery.current;
    const controller = new AbortController();
    pending.current = controller;
    try {
      const result = await apiRequest<Dashboard>('/admin/rewards' + (term ? '?q=' + encodeURIComponent(term) : ''), { signal: controller.signal });
      if (controller.signal.aborted) return;
      setData(result);
      setReadFailed(false);
      setError('');
      setSaved(committed);
    } catch {
      if (controller.signal.aborted) return;
      setReadFailed(true);
      setError(committed ? 'Changes saved. Refresh to see the updated rewards.' : 'Unable to load rewards.');
    } finally {
      if (!controller.signal.aborted) setLoadedQuery(term);
    }
  }

  // Reload the queue after each confirmed change.
  async function update(path = '', body?: object, method = 'POST', key = path) {
    if (busy.has(key)) return false;
    setBusy(previous => new Set(previous).add(key));
    setSaved(false);
    setReadFailed(false);
    setError('');
    try {
      if (path) await apiRequest('/admin/rewards/' + path, { method, body: JSON.stringify(body) });
      await readDashboard(!!path);
      return true;
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Unable to save rewards.');
      return false;
    } finally {
      setBusy(previous => {
        const remaining = new Set(previous);
        remaining.delete(key);
        return remaining;
      });
    }
  }

  // Keep the editor mounted as the search changes.
  useEffect(() => {
    activeQuery.current = query;
    void readDashboard();
    return () => pending.current?.abort();
  }, [query]);

  // Publish the selected task and clear only after success.
  async function publish(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = new FormData(form);
    if (!fields.get('url')) fields.delete('url');
    if (await update('tasks', Object.fromEntries(fields))) form.reset();
  }

  if (!data) return error ? <ReadError message={error} retry={() => void update()} /> : <LoadingState />;
  return <section className="space-y-6">
    <h1 className="flex items-center gap-3 text-3xl font-bold">
      <img src="/mint-coin.svg" className="size-11" alt="" />Mint Coin rewards
    </h1>
    <input type="search" className="control" maxLength={200} value={search}
      placeholder="Search reward tasks and social links" aria-label="Search reward tasks and social links"
      onChange={event => setSearch(event.target.value)} />
    {searching && !busy.size && <p role="status">Searching rewards...</p>}
    {query && !searching && !readFailed && <p role="status" className="text-sm text-ink/70">
      {data.tasks.length || data.links.length
        ? <><a href="#reward-tasks" className="font-semibold text-primary underline">{data.tasks.length} matching tasks</a> · {data.links.length} matching links</>
        : 'No matching tasks or links.'}
    </p>}
    {busy.has('') && <p role="status">Updating rewards...</p>}
    {error && (readFailed ? <ReadError message={error} retry={() => void update()} /> : <p role="alert">{error}</p>)}
    {saved && <p role="status" className="fixed right-5 bottom-5 z-10 rounded-xl bg-white p-3 shadow">{error || 'Changes saved'}</p>}
    <SectionBoundary label="reward settings"><RewardSettings data={data} searching={!!query} busy={busy} update={update} /></SectionBoundary>
    <h2 className="text-xl font-bold">Reward tasks</h2>
    <form onSubmit={publish} className="flex flex-wrap gap-3 rounded-2xl bg-primary/10 p-5">
      <input className={field} name="title" maxLength={100} placeholder="Task instructions" required />
      <select className={field} name="kind" aria-label="Task type">
        <option value="manual">Open link (one-time)</option><option value="ad">Rewarded ad (daily)</option>
      </select>
      <input className={field} name="url" type="url" placeholder="HTTPS link for link tasks" />
      <input className={field + ' w-32'} name="coins" type="number" placeholder="Mint Coins" min={1} max={1000000} required />
      <button className={button} disabled={busy.has('tasks')}>Publish task</button>
    </form>
    <h2 id="reward-tasks" className="text-xl font-bold">Tasks</h2>
    <p>Built-in rewards are always available. You can change their Mint Coin amounts.</p>
    {data?.tasks.map(task => <form key={task._id} className="flex flex-wrap items-center gap-3 border-b border-ink/10 pb-4"
      onSubmit={event => {
        event.preventDefault();
        void update('tasks/' + task._id, { coins: new FormData(event.currentTarget).get('coins') }, 'PATCH');
      }}>
      <span className="min-w-40 flex-1 wrap-anywhere"><span className="flex flex-wrap items-center gap-2">
          <span className="font-semibold">{task.title}</span>
          <RewardFrequency daily={task.kind === 'checkin' || task.kind === 'ad'} />
        </span>
        <span className="text-sm text-ink/70">{task.builtin ? 'Built-in' : task.kind === 'ad' ? 'Rewarded ad' : 'Open link'}</span>
        {task.url && <span className="block text-sm text-ink/70">{task.url}</span>}
      </span>
      <label className="flex items-center gap-2"><img src="/mint-coin.svg" className="size-6" alt="" />Mint Coins <input key={task.coins} name="coins" className={field + ' w-28'} defaultValue={task.coins}
        type="number" min={1} max={1000000} required /></label>
      <button className={button} disabled={busy.has('tasks/' + task._id)}>Save</button>
      {!task.builtin && <button type="button" disabled={busy.has('active/' + task._id)} className={field + ' disabled:opacity-50'}
        onClick={() => update('tasks/' + task._id, { active: !task.active }, 'PATCH', 'active/' + task._id)}>{task.active ? 'Pause' : 'Resume'}</button>}
    </form>)}
  </section>;
}
