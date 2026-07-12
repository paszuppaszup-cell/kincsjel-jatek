// KINCSJEL — tiny sessionStorage TTL cache (#91). Wraps an async fetcher so
// repeated reads of the same data (e.g. listPublishedHunts across pages within
// one session) don't re-hit the network. Falls back to calling the fetcher
// directly if storage is unavailable or the entry is stale.

export async function cached(key, ttlMs, fetchFn) {
  const full = 'kincsjel:cache:' + key;
  try {
    const raw = sessionStorage.getItem(full);
    if (raw) {
      const { t, v } = JSON.parse(raw);
      if (Date.now() - t < ttlMs) return v;
    }
  } catch { /* ignore */ }
  const v = await fetchFn();
  try { sessionStorage.setItem(full, JSON.stringify({ t: Date.now(), v })); } catch { /* quota */ }
  return v;
}

export function invalidate(key) {
  try { sessionStorage.removeItem('kincsjel:cache:' + key); } catch { /* ignore */ }
}
