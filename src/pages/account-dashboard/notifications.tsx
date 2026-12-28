import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import clsx from 'clsx';
import { useQuery } from '@tanstack/react-query';
import { BellIcon, CheckIcon, ClockIcon, XMarkIcon } from '@heroicons/react/24/outline';
import DashboardLayout from '@/components/ui/dashboard-layout';
import LoadMore from '@/components/dashboard/loadMore';
import { Button } from '@/components/ui/primitives/Button';
import { EmptyState } from '@/components/ui/primitives/EmptyState';
import { ErrorState } from '@/components/ui/primitives/ErrorState';
import { SkeletonRow } from '@/components/ui/primitives/Skeleton';
import { useAuth } from '@/context/AuthContext';
import { useLanguage } from '@/hooks/use-language';
import {
  useNotificationStore,
  type Notification,
  type NotificationFilterType,
  type NotificationType,
} from '@/store/notification.store';
import api from '@/utils/api';
import { formatDateHeading, formatDateTime } from '@/utils/date';
import { toMessage } from '@/utils/error-message';
import { formatPrice } from '@/utils/money';

const PAGE_SIZE = 20;

type ApiNotification = {
  id: number;
  type?: string;
  order_id?: number | null;
  request_id?: string | number | null;
  amount?: number | string;
  message?: string;
  created_at: string;
  read_at?: string | null;
};
type ApiPage = { notifications: ApiNotification[]; unread_count: number; total: number };

/**
 * The single source of truth for how a notification's `type` (from
 * NotificationController::present() on the backend) renders: which of the
 * three visual states it gets, and the bilingual title/description.
 *
 * Covers every type the backend's create*Notification factories actually
 * emit — credit_approved/rejected/pending, order_approved/rejected,
 * order_cancelled (a supplier auto-refund, same negative outcome as a
 * rejection), kyc_approved/kyc_rejected — plus 'kyc' and 'general' as an
 * honest fallback. ('kyc' is what rows written before createKycNotification
 * started setting the `type` column present as; it cannot tell approval from
 * rejection, so it stays neutral rather than guessing.)
 *
 * `notification.message` is the backend's own translated sentence, resolved
 * from data.message_key (or reconstructed from type / status on older rows)
 * under the request locale — it wins. The literals below only run when the
 * API sent no message at all.
 */
function deriveNotificationDisplay(
  notification: { type?: string; amount?: number | string; message?: string },
  isArabic: boolean
): { status: NotificationType; title: string; description: string } {
  const amount = formatPrice(notification.amount);

  switch (notification.type) {
    case 'credit_approved':
      return {
        status: 'success',
        title: isArabic ? 'تمت إضافة الرصيد' : 'Credits added',
        description: notification.message ||
          (isArabic ? `تمت الموافقة على طلب الرصيد الخاص بك وتمت إضافة ${amount} إلى رصيدك.` : `Your credit request has been approved and ${amount} has been added to your balance.`),
      };
    case 'credit_rejected':
      return {
        status: 'rejected',
        title: isArabic ? 'تم رفض طلب الرصيد' : 'Credit request rejected',
        description: notification.message ||
          (isArabic ? `تم رفض طلب الرصيد الخاص بك بقيمة ${amount}.` : `Your credit request for ${amount} has been rejected.`),
      };
    case 'credit_pending':
      return {
        status: 'pending',
        title: isArabic ? 'طلب الرصيد قيد المراجعة' : 'Credit request under review',
        description: notification.message ||
          (isArabic ? `طلب الرصيد الخاص بك بقيمة ${amount} قيد المراجعة.` : `Your credit request for ${amount} is pending review.`),
      };
    case 'order_approved':
      return {
        status: 'success',
        title: isArabic ? 'تم تسليم الطلب' : 'Order delivered',
        description: notification.message ||
          (isArabic ? 'تمت الموافقة على طلبك. افتح "طلباتي" لعرض الرمز أو تفاصيل التسليم.' : 'Your order has been approved. Open My Orders to see your code or delivery details.'),
      };
    case 'order_rejected':
      return {
        status: 'rejected',
        title: isArabic ? 'تم رفض الطلب' : 'Order rejected',
        description: notification.message ||
          (isArabic ? 'تم رفض طلبك وتمت إعادة المبلغ إلى رصيدك.' : 'Your order was rejected and the credits have been returned to your balance.'),
      };
    case 'order_cancelled':
      return {
        status: 'rejected',
        title: isArabic ? 'تم إلغاء الطلب' : 'Order cancelled',
        description: notification.message ||
          (isArabic ? 'تم إلغاء طلبك من قبل المورد وتمت إعادة رصيدك.' : 'Your order was cancelled by the supplier and your credits have been refunded.'),
      };
    case 'kyc_approved':
      return {
        status: 'success',
        title: isArabic ? 'تم توثيق الحساب' : 'Account verified',
        description: notification.message ||
          (isArabic ? 'تم توثيق حسابك. يمكنك الآن استخدام جميع ميزات المنصة.' : 'Your account has been verified. You can now use all platform features.'),
      };
    case 'kyc_rejected':
      return {
        status: 'rejected',
        title: isArabic ? 'تم رفض التوثيق' : 'Verification rejected',
        description: notification.message ||
          (isArabic ? 'تم رفض مستندات التوثيق الخاصة بك. يرجى إعادة إرسالها.' : 'Your verification documents were rejected. Please resubmit your documents.'),
      };
    case 'kyc':
      return {
        status: 'pending',
        title: isArabic ? 'تحديث حالة التحقق' : 'Verification update',
        description: notification.message || (isArabic ? 'هناك تحديث على حالة توثيق حسابك.' : 'There is an update on your account verification.'),
      };
    default:
      return {
        status: 'pending',
        title: isArabic ? 'إشعار' : 'Notification',
        description: notification.message || (isArabic ? 'لديك إشعار جديد.' : 'You have a new notification.'),
      };
  }
}

/** Where a notification leads, when it is about something with a page of its own. */
function hrefOf({ type = '', order_id }: ApiNotification): string | undefined {
  if (order_id) return `/account-dashboard/my-orders/${order_id}`;
  if (type.startsWith('credit')) return '/account-dashboard/my-payments';
  if (type === 'kyc_rejected') return '/account-verification';
  return undefined;
}

function fromApi(row: ApiNotification, isArabic: boolean): Notification {
  return {
    id: row.id,
    ...deriveNotificationDisplay(row, isArabic),
    date: row.created_at,
    readStatus: row.read_at ? 'read' : 'unread',
    type: row.type?.startsWith('credit') ? 'credit' : row.order_id ? 'order' : 'system',
    href: hrefOf(row),
  };
}

const STATUS_ICON: Record<NotificationType, { icon: typeof CheckIcon; className: string }> = {
  success: { icon: CheckIcon, className: 'bg-green-700' },
  rejected: { icon: XMarkIcon, className: 'bg-app-red' },
  pending: { icon: ClockIcon, className: 'bg-orange-700' },
};

const FILTERS: { key: NotificationFilterType; en: string; ar: string }[] = [
  { key: 'all', en: 'All', ar: 'الكل' },
  { key: 'success', en: 'Completed', ar: 'مكتمل' },
  { key: 'rejected', en: 'Rejected', ar: 'مرفوض' },
  { key: 'credits', en: 'Credits', ar: 'الرصيد' },
];

export default function NotificationsPage() {
  const {
    notifications,
    filter,
    setFilter,
    setNotifications,
    appendNotifications,
    markAsRead,
    markAllAsRead,
    clearAll,
    deleteNotification,
  } = useNotificationStore();
  const { isAuthenticated, token } = useAuth();
  const { locale } = useLanguage();
  const isArabic = locale === 'ar';
  const t = (en: string, ar: string) => (isArabic ? ar : en);

  // Rows on the server, and whether the screen was cleared (nothing more to load then).
  const [total, setTotal] = useState(0);
  const [busy, setBusy] = useState<'more' | 'delete-read' | number | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const fetchPage = async (page: number): Promise<ApiPage> =>
    (await api.get(`/${locale}/user/notifications`, { params: { page, limit: PAGE_SIZE } })).data;

  // The first page. networkMode and retry are deliberate (see CLAUDE.md): this page has to tell
  // "loaded, empty" from "still loading".
  const { data: firstPage, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['notifications', locale],
    queryFn: () => fetchPage(1),
    enabled: Boolean(isAuthenticated && token),
    // Never kept after leaving the page: deleting and marking as read change the store and the
    // server, not this copy, so coming back would bring deleted notifications back.
    gcTime: 0,
    networkMode: 'always',
    retry: false,
    // It would refill a list the customer has cleared.
    refetchOnReconnect: false,
    // Every reload is a new object, so the effect below also runs when page 1 did not change.
    structuralSharing: false,
  });

  // The store is what the page and the header's badge read; the query only loads.
  useEffect(() => {
    if (!firstPage) return;
    setNotifications(firstPage.notifications.map((row) => fromApi(row, isArabic)), firstPage.unread_count);
    setTotal(firstPage.total);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- a new language is a new first page
  }, [firstPage, setNotifications]);

  const attempt = async (what: NonNullable<typeof busy>, action: () => Promise<void>) => {
    if (busy !== null) return;
    setBusy(what);
    setActionError(null);
    try {
      await action();
    } catch (err) {
      setActionError(toMessage(err, locale));
    } finally {
      setBusy(null);
    }
  };

  const loadMore = () =>
    attempt('more', async () => {
      const page = await fetchPage(Math.floor(notifications.length / PAGE_SIZE) + 1);
      appendNotifications(page.notifications.map((row) => fromApi(row, isArabic)), page.unread_count);
      setTotal(page.total);
    });

  const remove = (id: number) =>
    attempt(id, async () => {
      await api.delete(`/user/notifications/${id}`);
      deleteNotification(id);
      setTotal((n) => Math.max(0, n - 1));
    });

  // Deletes read ones on every page, so the list is loaded again.
  const removeRead = () =>
    attempt('delete-read', async () => {
      await api.delete('/user/notifications/delete-read');
      await refetch();
    });

  const read = (notification: Notification) => {
    if (notification.readStatus === 'read') return;
    markAsRead(notification.id);
    api.post(`/user/notifications/${notification.id}/read`).catch(() => {
      // Not worth a message: it shows as unread again on the next visit.
    });
  };

  const readAll = () => {
    markAllAsRead();
    api.post('/user/notifications/read-all').catch((err) => setActionError(toMessage(err, locale)));
  };

  const clearScreen = () => {
    clearAll();
    setTotal(0);
  };

  const groups = useMemo(() => {
    const byDay = new Map<string, Notification[]>();
    notifications
      .filter((n) => filter === 'all' || (filter === 'credits' ? n.type === 'credit' : n.status === filter))
      .forEach((n) => {
        const day = new Date(n.date).toDateString();
        byDay.set(day, [...(byDay.get(day) ?? []), n]);
      });
    return [...byDay.entries()];
  }, [notifications, filter]);

  const dayHeading = (day: string) => {
    const today = new Date();
    const yesterday = new Date();
    yesterday.setDate(today.getDate() - 1);
    if (day === today.toDateString()) return t('Today', 'اليوم');
    if (day === yesterday.toDateString()) return t('Yesterday', 'أمس');
    return formatDateHeading(day, locale);
  };

  return (
    <DashboardLayout>
      <div className="flex w-full flex-col gap-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <h1 className="text-[clamp(24px,5vw,36px)] font-semibold uppercase leading-tight tracking-tight text-app-red">
            {t('Notifications', 'الإشعارات')}
          </h1>
          {notifications.length > 0 && (
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" className="min-h-[44px]" onClick={readAll}>{t('Mark all as read', 'تعليم الكل كمقروء')}</Button>
              <Button variant="outline" className="min-h-[44px]" loading={busy === 'delete-read'} onClick={removeRead}>{t('Delete read', 'حذف المقروء')}</Button>
              {/* Only empties the screen, by the owner's decision: the delete buttons delete. */}
              <Button variant="outline" className="min-h-[44px]" onClick={clearScreen}>{t('Clear all', 'مسح الكل')}</Button>
            </div>
          )}
        </div>

        <div role="group" aria-label={t('Filter notifications', 'تصفية الإشعارات')} className="flex gap-1 overflow-x-auto p-0.5">
          {FILTERS.map(({ key, en, ar }) => (
            <button
              key={key}
              type="button"
              aria-pressed={filter === key}
              onClick={() => setFilter(key)}
              className={clsx(
                'min-h-[44px] shrink-0 whitespace-nowrap border-b-2 px-4 font-medium',
                filter === key ? 'border-app-red text-app-red' : 'border-transparent text-app-black hover:text-app-red dark:text-white'
              )}
            >
              {t(en, ar)}
            </button>
          ))}
        </div>

        {actionError && <p role="alert" className="font-semibold text-red-600 dark:text-red-400">{actionError}</p>}

        {isLoading ? (
          <div role="status" aria-label={t('Loading notifications', 'جارٍ تحميل الإشعارات')} className="flex flex-col gap-3">
            {[0, 1, 2].map((i) => <SkeletonRow key={i} />)}
          </div>
        ) : isError ? (
          <ErrorState message={toMessage(error, locale)} onRetry={() => refetch()} />
        ) : (
          <>
            {groups.length === 0 && (
              <EmptyState
                icon={<BellIcon className="h-10 w-10" />}
                title={notifications.length === 0 ? t('No notifications to show', 'لا توجد إشعارات') : t('None of this kind in the list', 'لا يوجد إشعارات من هذا النوع في القائمة')}
              />
            )}
            {groups.map(([day, rows]) => (
              <section key={day} className="flex flex-col gap-3">
                <h2 className="text-lg font-medium text-app-black dark:text-white">{dayHeading(day)}</h2>
                <ul className="flex flex-col gap-3">
                  {rows.map((row) => (
                    <NotificationRow
                      key={row.id}
                      row={row}
                      locale={locale}
                      deleting={busy === row.id}
                      onRead={() => read(row)}
                      onDelete={() => remove(row.id)}
                    />
                  ))}
                </ul>
              </section>
            ))}
            <LoadMore shown={notifications.length} total={total} loading={busy === 'more'} onClick={loadMore} locale={locale} />
          </>
        )}
      </div>
    </DashboardLayout>
  );
}

type RowProps = { row: Notification; locale: string; deleting: boolean; onRead: () => void; onDelete: () => void };

function NotificationRow({ row, locale, deleting, onRead, onDelete }: RowProps) {
  const isArabic = locale === 'ar';
  const { icon: Icon, className } = STATUS_ICON[row.status];
  const unread = row.readStatus === 'unread';

  const content = (
    <>
      <span aria-hidden="true" className={clsx('flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-white', className)}>
        <Icon className="h-5 w-5" strokeWidth={2.5} />
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-1 text-start">
        <span className="font-bold text-app-black dark:text-white">
          {row.title}
          {unread && (
            <span className="ms-2 inline-block rounded-full bg-app-red px-2 py-0.5 align-middle text-xs font-semibold text-white">
              {isArabic ? 'جديد' : 'New'}
            </span>
          )}
        </span>
        <span dir="auto" className="break-words text-sm text-gray-700 dark:text-gray-200 sm:text-base">{row.description}</span>
        <span className="text-xs text-gray-600 dark:text-gray-300"><bdi>{formatDateTime(row.date, locale)}</bdi></span>
      </span>
    </>
  );
  const area = 'flex min-w-0 flex-1 items-start gap-4 rounded-2xl p-4';

  return (
    <li className={clsx('flex items-start rounded-2xl', unread ? 'bg-[#F3F3F3] dark:bg-[#1a1a1a]' : 'border border-gray-200 dark:border-gray-700')}>
      {row.href ? (
        <Link href={row.href} onClick={onRead} className={clsx(area, 'hover:bg-black/5 dark:hover:bg-white/5')}>{content}</Link>
      ) : unread ? (
        <button type="button" onClick={onRead} className={clsx(area, 'hover:bg-black/5 dark:hover:bg-white/5')}>{content}</button>
      ) : (
        <div className={area}>{content}</div>
      )}
      <button
        type="button"
        onClick={onDelete}
        disabled={deleting}
        aria-label={`${isArabic ? 'حذف الإشعار' : 'Delete notification'}: ${row.title}`}
        className="m-1.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-app-red hover:bg-app-red/10 disabled:opacity-50"
      >
        <XMarkIcon className="h-5 w-5" aria-hidden="true" />
      </button>
    </li>
  );
}
