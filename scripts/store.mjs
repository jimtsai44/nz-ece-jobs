export const emptyStore = () => ({
  meta: { started: null, lastAttempt: null, lastSuccess: null, latestDate: null, error: null },
  history: [],
  jobs: [],
});

/** Merge one complete collection. Vacancies that disappear are kept, with a removal date. */
export function merge(store, found, now, today) {
  const first = !store.meta.lastSuccess;
  const byId = new Map(store.jobs.map((j) => [j.id, j]));
  const seen = new Set();
  for (const job of found) {
    seen.add(job.id);
    const old = byId.get(job.id);
    byId.set(job.id, {
      ...job,
      // On the first run everything is unseen, so rely on the Gazette's own listing date.
      firstSeen: old?.firstSeen ?? (first && job.listed !== today ? job.listed ?? 'before' : today),
      removed: null,
    });
  }
  for (const job of byId.values()) {
    if (!seen.has(job.id) && !job.removed) job.removed = today;
  }
  const jobs = [...byId.values()].sort(
    (a, b) => (b.listed ?? '').localeCompare(a.listed ?? '') || b.id.localeCompare(a.id),
  );
  const entry = {
    date: today,
    open: found.length,
    added: jobs.filter((j) => j.firstSeen === today).length,
    removed: jobs.filter((j) => j.removed === today).length,
  };
  return {
    meta: {
      started: store.meta.started ?? today,
      lastAttempt: now, lastSuccess: now, latestDate: today, error: null,
    },
    history: [...store.history.filter((h) => h.date !== today), entry],
    jobs,
  };
}

export const recordFailure = (store, now, message) => ({
  ...store, meta: { ...store.meta, lastAttempt: now, error: message },
});
