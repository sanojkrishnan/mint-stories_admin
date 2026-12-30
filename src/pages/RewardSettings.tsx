import { RewardFrequency } from './RewardFrequency';
import type { FormEvent } from 'react';

type Queue = 'video' | 'follow' | 'subscribe';
type Rule = { coins: number; limit: number };
export type Settings = Record<Queue, Rule> & {
  products: { id: string; title?: string; coins?: number; price: number }[];
  links: { _id: string; queue: Queue; url: string }[];
};
type Props = { searching?: boolean; data: Settings; busy: Set<string>; update: (path: string, body: object, method?: string, key?: string) => Promise<boolean> };
const field = 'w-full rounded-xl border border-ink/20 bg-white px-3 py-2';
const button = 'rounded-xl bg-primary px-4 py-2 font-semibold text-white disabled:opacity-50';

// Keep separate daily quotas and append new destinations in the entered order.
function QueueEditor({ data, queue, busy, update, searching }: Props & { queue: Queue }) {
  const links = data.links.filter(link => link.queue === queue);
  const rule = data[queue];

  // Preserve the draft on validation errors.
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    const urls = String(values.get('urls')).split(/\r?\n/).map(line => line.trim()).filter(Boolean);
    if (await update('queue', { queue, urls, coins: values.get('coins'), limit: values.get('limit') }, 'POST', 'queue/' + queue)) {
      (form.elements.namedItem('urls') as HTMLTextAreaElement).value = '';
    }
  }

  return <form onSubmit={save} className="min-w-0 space-y-4 rounded-2xl border border-ink/15 p-5">
    <h3 className="flex flex-wrap items-center gap-2 text-lg font-bold">{queue === 'video' ? 'Watch videos' : queue === 'subscribe' ? 'Subscribe' : 'Follow'} <RewardFrequency daily /></h3>
    <div className="grid grid-cols-2 gap-3">
      <label>Mint Coins per link<input className={field} type="number" min={1} max={1000000}
        name="coins" defaultValue={rule.coins} required /></label>
      <label>Daily limit<input className={field} type="number" min={1} readOnly
        name="limit" defaultValue={rule.limit} required /></label>
    </div>
    <label className="block">Add links in order
      <textarea className={field} rows={3} name="urls" placeholder="One HTTPS link per line" />
    </label>
    <button className={button} disabled={busy.has('queue/' + queue)}>Save queue</button>
    <details open={searching && links.length > 0}><summary className="cursor-pointer font-semibold">{searching ? 'Matching links' : 'Active links'} ({links.length})</summary>
      <ol className="max-h-64 list-decimal overflow-auto pl-6">
        {links.map(link => <li key={link._id} className="break-all border-b border-ink/10 py-2">
          {link.url} <button className="font-bold text-primary disabled:opacity-50" type="button" disabled={busy.has('link/' + link._id)}
            onClick={() => update('remove-link', { id: link._id }, 'POST', 'link/' + link._id)}>Remove</button>
        </li>)}
      </ol>
    </details>
  </form>;
}

// Edit all price points together so the welcome price stays below the weekly rate.
export function RewardSettings(props: Props) {
  return <>
    <h2 className="text-xl font-bold">Social tasks</h2>
    <p>Each queue releases one link at a time, two minutes apart. Limits reset at midnight UTC.
      Opening the link earns coins. Use direct social links only, excluding TikTok.</p>
    <div className="grid gap-4 xl:grid-cols-2">
      <QueueEditor {...props} queue="video" />
      <QueueEditor {...props} queue="follow" />
      <QueueEditor {...props} queue="subscribe" />
    </div>
    <form className="space-y-4 rounded-2xl bg-primary/5 p-5" onSubmit={event => {
      event.preventDefault();
      void props.update('prices', Object.fromEntries(new FormData(event.currentTarget)));
    }}>
      <h2 className="text-xl font-bold">VIP and coin prices (INR)</h2>
      <p>Set the same INR prices in Google Play and App Store Connect. Checkout stops if prices differ.</p>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {props.data.products.map(item => <label key={item.id}>
          {item.coins ? item.coins + ' Mint Coins' : item.id.endsWith('welcome') ? 'Weekly VIP welcome' : item.title + ' VIP'}
          <input className={field} name={item.id} type="number" min={1} max={1000000} defaultValue={item.price} required />
        </label>)}
      </div>
      <button className={button} disabled={props.busy.has('prices')}>Save prices</button>
    </form>
  </>;
}
