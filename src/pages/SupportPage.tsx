import { useEffect, useRef, useState } from 'react';
import { apiRequest } from '../services/apiClient';

type Message = { _id: string; kind: 'contact' | 'feedback'; message: string; replyEmail?: string; createdAt: string };
type Page = { items: Message[]; next: string | null };

// Show contact requests and feedback in reverse submission order.
export function SupportPage() {
  const [page, setPage] = useState<Page>();
  const [busy, setBusy] = useState<'initial' | 'refresh' | 'more' | null>('initial');
  const latest = useRef(0);
  const [failed, setFailed] = useState(false);

  // Append older messages or start again from the newest submission.
  async function load(before?: string | null) {
    const version = ++latest.current;
    setBusy(before ? 'more' : 'refresh');
    setFailed(false);
    try {
      const result = await apiRequest<Page>('/admin/support' + (before ? '?before=' + before : ''));
      if (version !== latest.current) return;
      setPage(previous => before && previous ? { ...result, items: [...previous.items, ...result.items] } : result);
    } catch {
      if (version === latest.current) setFailed(true);
    } finally { if (version === latest.current) setBusy(null); }
  }

  // Request the first page when the administrator opens Support.
  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    apiRequest<Page>('/admin/support', { signal })
      .then(result => { if (!signal.aborted) setPage(result); })
      .catch(() => { if (!signal.aborted) setFailed(true); })
      .finally(() => { if (!signal.aborted) setBusy(null); });
    return () => controller.abort();
  }, []);

  return <section className="space-y-4">
    <div className="flex items-center justify-between">
      <h1 className="text-2xl font-bold">Support inbox</h1>
      <button disabled={busy === 'initial' || busy === 'refresh'} onClick={() => load()} className="text-primary font-semibold">{busy === 'refresh' ? 'Refreshing...' : 'Refresh'}</button>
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
    {busy === 'initial' && <p>Loading messages...</p>}
    {page?.next && <button disabled={busy === 'more'} onClick={() => load(page.next)}
      className="rounded-xl bg-primary px-4 py-2 text-white">{busy === 'more' ? 'Loading...' : 'Load older messages'}</button>}
  </section>;
}
