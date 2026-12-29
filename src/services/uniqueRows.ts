// Keep each record once if neighbouring pages overlap after a catalogue change.
export function uniqueRows<T extends { _id: string } | { id: string }>(data?: { pages: { items: T[] }[] }) {
  if (!data) return undefined;
  const rows = new Map<string, T>();
  for (const page of data.pages) {
    for (const row of page.items) rows.set('_id' in row ? row._id : row.id, row);
  }
  return Array.from(rows.values());
}
