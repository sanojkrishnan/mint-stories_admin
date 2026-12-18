import { useEffect, useState, type FormEvent } from 'react';
import { apiRequest } from '../services/apiClient';

type Task = { builtin?: string; _id: string; title: string; kind: string; coins: number; active: boolean };
type Claim = { _id: string; taskId: Task; proof: string; coins: number };
type Dashboard = { tasks: Task[]; claims: Claim[] };
const button = 'rounded-xl bg-primary px-4 py-2 font-semibold text-white disabled:opacity-50';
const field = 'rounded-xl border border-ink/20 px-3 py-2';

// Publish individual offers and review the oldest submitted proofs.
export function RewardsPage() {
  const [data, setData] = useState<Dashboard>();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  // Reload the queue after each confirmed change.
  async function update(path = '', body?: object, method = 'POST') {
    setBusy(true);
    setError('');
    try {
      if (path) await apiRequest('/admin/rewards/' + path, { method, body: JSON.stringify(body) });
      setData(await apiRequest<Dashboard>('/admin/rewards'));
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
    {error && <p role="alert">{error}</p>}
    <form onSubmit={publish} className="flex flex-wrap gap-3 rounded-2xl bg-primary/10 p-5">
      <input className={field} name="title" maxLength={100} placeholder="Task instructions" required />
      <select className={field} name="kind" aria-label="Task type">
        <option value="manual">Review proof</option><option value="ad">Rewarded ad</option>
      </select>
      <input className={field} name="url" type="url" placeholder="Optional HTTPS link" />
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
    <h2 className="text-xl font-bold">Pending proof</h2>
    <button className={field} disabled={busy} onClick={() => update()}>Refresh queue</button>
    {data?.claims.length === 0 && <p>No pending submissions.</p>}
    {data?.claims.map(claim => <article key={claim._id} className="space-y-3 rounded-xl border border-ink/10 p-4">
      <strong className="flex items-center gap-2">{claim.taskId.title}
        <img src="/mint-coin.svg" className="size-6" alt="" />+{claim.coins} Mint Coins</strong>
      <p className="break-all">{claim.proof}</p>
      <button className={button} disabled={busy} onClick={() => update('review', { claimId: claim._id, approve: true })}>Approve</button>
      <button className={field + ' ml-3'} disabled={busy} onClick={() => update('review', { claimId: claim._id, approve: false })}>Reject</button>
    </article>)}
  </section>;
}
