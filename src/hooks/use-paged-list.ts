import { useCallback, useEffect, useRef, useState } from 'react';

type Page<T> = { items: T[]; total: number };

/** The API's largest page. */
const MAX_LIMIT = 100;

function withoutRepeats<T extends { id: number | string }>(rows: T[]): T[] {
  const seen = new Set<number | string>();
  return rows.filter((row) => !seen.has(row.id) && seen.add(row.id));
}

/**
 * One tab of a list the API filters and pages ("My orders", "My payments").
 *
 * `key` names what is on screen (language and tab). Changing it empties the list and loads
 * again, and a reply that belongs to an earlier key is dropped, so a slow answer for one tab
 * can never fill another.
 */
export function usePagedList<T extends { id: number | string }>(
  load: (page: number, limit: number) => Promise<Page<T>>,
  key: string,
  pageSize: number
) {
  const [items, setItems] = useState<T[]>([]);
  const [total, setTotal] = useState(0);
  const [error, setError] = useState<unknown>(null);
  const [busy, setBusy] = useState<'loading' | 'more' | 'refreshing' | null>('loading');

  // Always the current tab's loader and rows, also for a timer started on an earlier render.
  const current = useRef({ load, items, busy });
  current.current = { load, items, busy };
  const request = useRef(0);

  const run = useCallback(async (kind: 'loading' | 'more' | 'refreshing', page: number, limit: number) => {
    const id = ++request.current;
    setBusy(kind);
    if (kind !== 'refreshing') setError(null);
    try {
      const reply = await current.current.load(page, limit);
      if (id !== request.current) return;
      setItems((shown) => {
        // A new row on the server shifts the pages, so the next page can repeat a shown row.
        if (kind === 'more') return withoutRepeats([...shown, ...reply.items]);
        // Longer than one page can hold: the rows past it stay as they were.
        if (kind === 'refreshing' && shown.length > limit) return withoutRepeats([...reply.items, ...shown.slice(limit)]);
        return reply.items;
      });
      setTotal(reply.total);
      setError(null);
    } catch (err) {
      // A failed background refresh keeps the rows that are already on screen.
      if (id === request.current && kind !== 'refreshing') setError(err);
    } finally {
      if (id === request.current) setBusy(null);
    }
  }, []);

  const reload = useCallback(() => run('loading', 1, pageSize), [run, pageSize]);

  const loadMore = useCallback(
    () => run('more', Math.floor(current.current.items.length / pageSize) + 1, pageSize),
    [run, pageSize]
  );

  /** Reads every row on screen again, without a spinner. */
  const refresh = useCallback(() => {
    // Never cancels a load the customer is waiting for.
    if (current.current.busy) return;
    const wanted = Math.max(pageSize, Math.ceil(current.current.items.length / pageSize) * pageSize);
    run('refreshing', 1, Math.min(wanted, MAX_LIMIT));
  }, [run, pageSize]);

  useEffect(() => {
    setItems([]);
    setTotal(0);
    reload();
    const latest = request;
    return () => {
      latest.current++;
    };
  }, [key, reload]);

  return {
    items,
    total,
    error,
    loading: busy === 'loading',
    loadingMore: busy === 'more',
    refreshing: busy === 'refreshing',
    hasMore: items.length < total,
    reload,
    loadMore,
    refresh,
  };
}
