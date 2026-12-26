import { useSession } from 'next-auth/react';
import { audienceKeyFor } from '@/utils/catalog-audience';

/**
 * Who the storefront catalog is being shown to: 'loading' until the session is known,
 * then 'guest' or `t:<user type id>`.
 *
 * An admin can restrict a product or a variation to some user types, so the catalog the
 * API returns depends on the caller. A page that fetched it as a guest while the session
 * was still loading must fetch again once the real audience is known: put this key in
 * the fetch effect's dependencies and skip the fetch while it is 'loading'.
 */
export const useCatalogAudienceKey = (): string => {
    const { data: session, status } = useSession();

    if (status === 'loading') return 'loading';
    if (status !== 'authenticated') return 'guest';

    return audienceKeyFor((session?.user as { user_types_id?: number | null } | undefined)?.user_types_id);
};
