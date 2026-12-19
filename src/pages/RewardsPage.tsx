import { useEffect, useState, type FormEvent } from 'react';
import { apiRequest } from '../services/apiClient';

type Task = { builtin?: string; _id: string; title: string; kind: string; coins: number; active: boolean };
import { RewardSettings, type Settings } from './RewardSettings';
type Dashboard = Settings & { tasks: Task[] };
const button = 'rounded-xl bg-primary px-4 py-2 font-semibold text-white disabled:opacity-50';
const field = 'rounded-xl border border-ink/20 px-3 py-2';

// Manage one-time offers, social queues and store pricing.
export function RewardsPage() {
  const [data, setData] = useState<Dashboard>();
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  // Reload the queue after each confirmed change.
  async function update(path = '', body?: object, method = 'POST') {
    setBusy(true);
    setSaved(false);
    setError('');
    try {
      if (path) await apiRequest('/admin/rewards/' + path, { method, body: JSON.stringify(body) });
      setData(await apiRequest<Dashboard>('/admin/rewards'));
      setSaved(true);
      return true;
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Unable to load rewards.');
      return false;
    } finally { setBusy(false); }
  }

  // Load offers on first visit.
  useEffect(() => {
    let current = true;
    apiRequest<Dashboard>('/admin/rewards')
      .then(result => { if (current) setData(result); })
      .catch(() => { if (current) setError('Unable to load rewards.'); });
    return () => { current = false; };
  }, []);

  // Publish the selected task and clear only after success.
  async function publish(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = new FormData(form);
    if (!fields.get('url')) fields.delete('url');
    if (await update('tasks', Object.fromEntries(fields))) form.reset();
  }

  return <section className="space-y-6">
    <h1 className="flex items-center gap-3 text-3xl font-bold">
      <img src="/mint-coin.svg" className="size-11" alt="" />Mint Coin rewards
    </h1>
    {(error || saved) && <p role="status" className="sticky top-2 z-10 rounded-xl bg-white p-3 shadow">{error || 'Changes saved'}</p>}
    {data && <RewardSettings data={data} busy={busy} update={update} />}
    <h2 className="text-xl font-bold">One-time tasks</h2>
    <form onSubmit={publish} className="flex flex-wrap gap-3 rounded-2xl bg-primary/10 p-5">
      <input className={field} name="title" maxLength={100} placeholder="Task instructions" required />
      <select className={field} name="kind" aria-label="Task type">
        <option value="manual">Open link</option><option value="ad">Rewarded ad</option>
      </select>
      <input className={field} name="url" type="url" placeholder="HTTPS link for link tasks" />
      <input className={field + ' w-32'} name="coins" type="number" placeholder="Mint Coins" min={1} max={1000000} required />
      <button className={button} disabled={busy}>Publish task</button>
    </form>
    <h2 className="text-xl font-bold">Tasks</h2>
    <p>Built-in rewards are always available. You can change their Mint Coin amounts.</p>
    {data?.tasks.map(task => <form key={task._id} className="flex flex-wrap items-center gap-3 border-b border-ink/10 pb-4"
      onSubmit={event => {
        event.preventDefault();
        void update('tasks/' + task._id, { coins: new FormData(event.currentTarget).get('coins') }, 'PATCH');
      }}>
      <span className="flex-1">{task.title} ({task.builtin ? 'Built-in' : task.kind})</span>
      <label className="flex items-center gap-2"><img src="/mint-coin.svg" className="size-6" alt="" />Mint Coins <input key={task.coins} name="coins" className={field + ' w-28'} defaultValue={task.coins}
        type="number" min={1} max={1000000} required /></label>
      <button className={button} disabled={busy}>Save</button>
      {!task.builtin && <button type="button" disabled={busy} className={field}
        onClick={() => update('tasks/' + task._id, { active: !task.active }, 'PATCH')}>{task.active ? 'Pause' : 'Resume'}</button>}
    </form>)}
  </section>;
}
