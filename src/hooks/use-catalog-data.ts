import { useCallback, useEffect, useState } from 'react';
import { useCatalogAudienceKey } from '@/hooks/use-catalog-audience-key';

/** What lib/server-catalog put in the page: the answer, for which address, and for whom. */
export interface CatalogProps<T> {
    ssr?: { key: string; audience: string; data: T } | null;
}

/** `/categories/a/b` from route params: the page's address, and the API's under the locale. */
export const catalogKey = (...slugs: unknown[]): string =>
    ['/categories', ...slugs.map((slug) => encodeURIComponent(String(slug)))].join('/');

interface Settled<T> {
    id: string;
    data: T | null;
    error: unknown;
}

/**
 * A catalog page's data: the server-rendered answer when it is for this address and this
 * viewer, otherwise fetched here (the server could not reach the API, or the customer
 * signed in or out since).
 *
 * Everything is derived during render, never copied into state by an effect: switching
 * language keeps the component mounted and only changes its props.
 *
 * @param key the API address, for example `/ar/categories/games`; empty while unknown
 */
export function useCatalogData<T>(ssr: CatalogProps<T>['ssr'], key: string, fetcher: () => Promise<T>) {
    const sessionAudience = useCatalogAudienceKey();
    const [attempt, setAttempt] = useState(0);
    const [settled, setSettled] = useState<Settled<T> | null>(null);

    const id = `${key}|${sessionAudience}|${attempt}`;
    const fromServer = ssr && attempt === 0 && ssr.key === key
        && (sessionAudience === 'loading' || sessionAudience === ssr.audience) ? ssr : null;
    const useServer = fromServer !== null;

    useEffect(() => {
        if (useServer || !key || sessionAudience === 'loading') return;
        let current = true;
        fetcher()
            .then((data) => current && setSettled({ id, data, error: null }))
            .catch((error) => {
                console.error(`Error fetching ${key}:`, error);
                if (current) setSettled({ id, data: null, error });
            });
        return () => {
            current = false;
        };
        // The fetcher is a new function on every render; `id` says what it fetches.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [id, useServer]);

    const mine = settled?.id === id ? settled : null;
    const reload = useCallback(() => setAttempt((n) => n + 1), []);

    return {
        data: fromServer ? fromServer.data : mine?.data ?? null,
        error: fromServer ? null : mine?.error ?? null,
        notFound: !fromServer && (mine?.error as { status?: number } | null)?.status === 404,
        isLoading: !fromServer && !mine,
        audience: fromServer ? fromServer.audience : sessionAudience,
        reload,
    };
}
