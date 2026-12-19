import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createServer } from 'vite';

const server = await createServer({ configFile: false, server: { middlewareMode: true, hmr: false },
  optimizeDeps: { noDiscovery: true } });
after(() => server.close());
const { AudienceSummary } = await server.ssrLoadModule('/src/components/AudienceSummary.tsx');
const { calendar, percentage, duration, axis } = await server.ssrLoadModule('/src/services/reportValues.ts');

// Use a missing middle day to verify the graph cannot silently interpolate through a gap.
test('reported dates, total time, completion and daily averages stay consistent', () => {
  const report = {
    from: '2026-01-31', to: '2026-02-03', missingDays: ['2026-02-01'],
    starts: 20, views: 12, viewerDays: 9, completions: 6, completionRate: 0.5, watchSeconds: 3723,
    daily: [
      { day: '2026-01-31', views: 5, uniqueViewers: 4, watchSeconds: 3600, completions: 2 },
      { day: '2026-02-02', views: 7, uniqueViewers: 5, watchSeconds: 123, completions: 4, provisional: true },
    ],
  };
  assert.equal(calendar(report)[1].row, undefined);
  const html = renderToStaticMarkup(createElement(AudienceSummary, { overview: report }));
  for (const value of ['31 Jan 2026', '2 Feb 2026', '2 of 3 days', '4.5', '1h 2m 3s', '50.0%',
    '12 · 60.0%', '6 · 30.0%', '7 views · 5 distinct viewers', 'Provisional']) assert.ok(html.includes(value), value);
  assert.doesNotMatch(html, /NaN|Infinity|undefined/);
});

// A day with no traffic has real zero counts and no completion denominator.
test('a single quiet day renders without fabricated rates', () => {
  const report = { from: '2026-03-01', to: '2026-03-02', missingDays: [], starts: 0, views: 0,
    completions: 0, completionRate: null, watchSeconds: 0, viewerDays: 0,
    daily: [{ day: '2026-03-01', views: 0, uniqueViewers: 0, watchSeconds: 0, completions: 0 }] };
  const html = renderToStaticMarkup(createElement(AudienceSummary, { overview: report }));
  assert.ok(html.includes('0 views · 0 distinct viewers'));
  assert.ok(html.includes('—'));
  assert.doesNotMatch(html, /NaN|Infinity|undefined/);
});

// Boundaries stay readable for small percentages, rounded minutes and very large traffic.
test('metric units and scales', () => {
  assert.equal(percentage(null), '—');
  assert.equal(percentage(0), '0.0%');
  assert.equal(percentage(0.99999), '>99.9%');
  assert.equal(duration(0.1), '<1s');
  assert.equal(duration(59.99), '1m');
  assert.equal(duration(3600), '1h');
  for (const maximum of [0, 1, 21, 100, 1000001]) assert.ok(axis(maximum).at(-1) >= maximum);
});
