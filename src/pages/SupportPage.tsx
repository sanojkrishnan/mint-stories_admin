import { useEffect, useState } from 'react';
import { apiRequest } from '../services/apiClient';

type Message = { _id: string; kind: 'contact' | 'feedback'; message: string; replyEmail?: string; createdAt: string };
type Page = { items: Message[]; next: string | null };

// Show contact requests and feedback in reverse submission order.
export function SupportPage() {
  const [page, setPage] = useState<Page>();
  const [busy, setBusy] = useState(true);
  const [failed, setFailed] = useState(false);

  // Append older messages or start again from the newest submission.
  async function load(before?: string | null) {
    setBusy(true);
    setFailed(false);
    try {
      const result = await apiRequest<Page>('/admin/support' + (before ? '?before=' + before : ''));
      setPage(previous => before && previous ? { ...result, items: [...previous.items, ...result.items] } : result);
    } catch {
      setFailed(true);
    } finally { setBusy(false); }
  }

  // Request the first page when the administrator opens Support.
  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    apiRequest<Page>('/admin/support', { signal })
      .then(result => { if (!signal.aborted) setPage(result); })
      .catch(() => { if (!signal.aborted) setFailed(true); })
      .finally(() => { if (!signal.aborted) setBusy(false); });
    return () => controller.abort();
  }, []);

  return <section className="space-y-4">
    <div className="flex items-center justify-between">
      <h1 className="text-2xl font-bold">Support inbox</h1>
      <button disabled={busy} onClick={() => load()} className="text-primary font-semibold">Refresh</button>
    </div>
    {failed && <p role="alert">Could not load messages. Please try again.</p>}
    {page?.items.length === 0 && <p>No messages yet.</p>}
    {page?.items.map(item => <article key={item._id} className="rounded-xl border border-ink/20 p-5 space-y-3">
      <div className="flex flex-wrap justify-between gap-2">
        <strong>{item.kind === 'contact' ? 'Contact request' : 'Feedback'}</strong>
        <time className="text-sm" dateTime={item.createdAt}>{new Date(item.createdAt).toLocaleString()}</time>
      </div>
      <p className="whitespace-pre-wrap wrap-anywhere">{item.message}</p>
      {item.replyEmail && <a className="text-primary underline break-all"
        href={'mailto:' + encodeURIComponent(item.replyEmail).replace('%40', '@')}>{item.replyEmail}</a>}
    </article>)}
    {busy && <p>Loading messages...</p>}
    {page?.next && <button disabled={busy} onClick={() => load(page.next)}
      className="rounded-xl bg-primary px-4 py-2 text-white">Load older messages</button>}
  </section>;
}
