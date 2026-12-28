import { useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useLanguage } from '@/hooks/use-language';
import api from '@/utils/api';
import { useNotificationStore } from '@/store/notification.store';

/**
 * Hydrates the notification bell's unread badge on mount.
 *
 * Before this, `useNotificationStore`'s `count` only became non-zero after the
 * user visited /account-dashboard/notifications at least once in the session —
 * nothing else ever called `setNotifications`. Since the bell itself was also
 * commented out in the header, this was moot; now that it's back, the badge
 * needs a real number as soon as the header mounts, on every page.
 *
 * Reads `unread_count` of the list, which counts every notification of the account and marks
 * nothing as read. One fetch on mount or when the customer changes, not a continuous poll.
 */
export function useNotificationCount() {
  const { isAuthenticated, token } = useAuth();
  const { locale } = useLanguage();
  const setUnreadCount = useNotificationStore((s) => s.setUnreadCount);

  useEffect(() => {
    if (!isAuthenticated || !token) return;

    let cancelled = false;

    api
      .get(`/${locale}/user/notifications`, { params: { limit: 1 } })
      .then(({ data }) => {
        if (!cancelled && typeof data?.unread_count === 'number') setUnreadCount(data.unread_count);
      })
      .catch(() => {
        // Non-critical: the badge just stays at its previous value.
      });

    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, token, locale, setUnreadCount]);
}
