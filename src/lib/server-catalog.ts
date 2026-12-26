import type { GetServerSidePropsContext } from 'next';
import { getToken } from 'next-auth/jwt';
import { proxyHeaders } from '@/lib/proxy-headers';
import { audienceKeyFor } from '@/utils/catalog-audience';
import type { CatalogProps } from '@/hooks/use-catalog-data';

/** Server only. The page waits for this, so a slow API must not hold it for long. */
const TIMEOUT_MS = 6000;

export type CatalogResult<T> = { status: 'ok' | 'not-found' | 'failed'; props: CatalogProps<T> };

/**
 * Reads a public catalog endpoint while rendering a page on the server, as the visitor who
 * asked: their token (a product can be limited to some user types), their language and their
 * IP. `failed` covers an outage and a 429 alike: the page then loads its data in the browser
 * and says so if that fails too, so a busy API never looks like "this page does not exist".
 *
 * The answer belongs to one visitor, so the page is never cached, and the token never goes
 * into the page's props.
 */
export async function loadCatalog<T>(context: GetServerSidePropsContext, path: string): Promise<CatalogResult<T>> {
    const locale = context.locale || 'en';
    const key = `/${locale}${path}`;
    context.res.setHeader('Cache-Control', 'private, no-store');

    try {
        const jwt = await getToken({ req: context.req });
        const response = await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}${key}`, {
            headers: {
                Accept: 'application/json',
                'Accept-Language': locale,
                ...(jwt?.laravelToken ? { Authorization: `Bearer ${jwt.laravelToken}` } : {}),
                ...proxyHeaders(context.req),
            },
            cache: 'no-store',
            signal: AbortSignal.timeout(TIMEOUT_MS),
        });

        if (response.status === 404) return { status: 'not-found', props: NOTHING };
        if (!response.ok) return { status: 'failed', props: NOTHING };

        const typeId = jwt?.laravelToken ? jwt.laravelUser?.user_types_id : null;
        return {
            status: 'ok',
            props: { ssr: { key, audience: audienceKeyFor(typeId), data: (await response.json()) as T } },
        };
    } catch (error) {
        console.error(`Could not render ${key} on the server:`, error instanceof Error ? error.message : error);
        return { status: 'failed', props: NOTHING };
    }
}

const NOTHING = { ssr: null };
