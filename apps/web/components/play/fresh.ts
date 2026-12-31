/** Deals puzzles a student has not had yet before any they have, oldest first, so rounds do not repeat. */
const read = (key: string): string[] => {
  try { const value: unknown = JSON.parse(localStorage.getItem(key) ?? "[]"); return Array.isArray(value) ? value as string[] : []; }
  catch { return []; }
};

export function freshFirst<T>(items: T[], key: string, id: (item: T) => string, count: number): T[] {
  const seen = read(key);
  return items.map(item => ({ item, at: seen.indexOf(id(item)), luck: Math.random() }))
    .sort((a, b) => a.at - b.at || a.luck - b.luck).slice(0, count).map(({ item }) => item);
}

export function markSeen(key: string, id: string) {
  try { localStorage.setItem(key, JSON.stringify([...read(key).filter(other => other !== id), id].slice(-600))); }
  catch { /* Without storage the deal is still shuffled. */ }
}
