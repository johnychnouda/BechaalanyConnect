import React, { useState, useMemo } from "react";
import DashboardLayout from "@/components/ui/dashboard-layout";
import TransactionFilter, { type ActivityFilter, type DateRange } from "@/components/general/TransactionFilter";
import { formatDate } from "@/utils/date";
import Link from "next/link";
import { Button } from "@/components/ui/primitives/Button";
import { Skeleton, SkeletonRow } from "@/components/ui/primitives/Skeleton";

import PageTitle from "@/components/ui/page-title";
import LoadMore from "@/components/dashboard/loadMore";
import { fetchAccountActivity, fetchCurrentUser } from "@/services/api.service";
import { useQuery } from "@tanstack/react-query";
import { useGlobalContext } from "@/context/GlobalContext";
import { useLanguage } from "@/hooks/use-language";
import { EmptyState } from "@/components/ui/primitives/EmptyState";
import { ErrorState } from "@/components/ui/primitives/ErrorState";
import { formatPrice } from '@/utils/money';
import { ORDER_STATUS, PAYMENT_STATUS, STATUS_TEXT, rowStatusOf, type StatusWords } from '@/utils/order-status';
import { deliveryStatusOf } from '@/utils/order';
import { toMessage } from '@/utils/error-message';
import { Order } from '@/context/AuthContext';


const ITEMS_PER_PAGE = 5; // Number of items to show initially and per load more

type RawOrder = Pick<Order, 'id' | 'statuses_id' | 'delivery_status' | 'created_at' | 'total_price'> & {
  product_variation?: { name?: string; product?: { name?: string } } | null;
};
type RawPayment = { id: number; statuses_id: number; credits_types?: { title?: string } | null; amount: string | number; created_at: string };

type ActivityItem = StatusWords & { key: string; href: string; direction: 'up' | 'down'; title: string; detail?: string; date: string; value: string };

export default function AccountDashboard() {
  const { dashboardSettings } = useGlobalContext();
  const { locale } = useLanguage();

  // Profile data — shares the ['user-profile', locale] React Query cache with AuthContext,
  // so the dashboard reuses the same /user/profile response instead of fetching it again.
  const {
    data: profilePayload,
    isLoading: isLoadingProfile,
    isError: isProfileError,
    refetch: refetchProfile,
  } = useQuery({
    queryKey: ['user-profile', locale],
    queryFn: () => fetchCurrentUser(locale),
    staleTime: 60 * 1000,
    retry: false,
    networkMode: 'always',
  });
  const profileData = profilePayload?.user;

  // Orders and payments of every status. No cache is kept between visits, so the list is
  // always current and never outlives the signed-in customer.
  const {
    data: activity,
    isLoading,
    isError: hasError,
    error: activityError,
    refetch: refetchActivity,
  } = useQuery({
    queryKey: ['account-activity', locale],
    queryFn: () => fetchAccountActivity(locale),
    staleTime: 0,
    gcTime: 0,
    retry: false,
    networkMode: 'always',
  });

  const [activeFilter, setActiveFilter] = useState<ActivityFilter>('all');
  const [displayedItemsCount, setDisplayedItemsCount] = useState(ITEMS_PER_PAGE);
  const [dateFilter, setDateFilter] = useState<DateRange>({ from: null, to: null });

  const orders = useMemo<ActivityItem[]>(
    () => (activity?.orders ?? []).map((order: RawOrder) => ({
      key: `order-${order.id}`,
      direction: 'up',
      href: `/account-dashboard/my-orders/${order.id}`,
      title: order.product_variation?.product?.name || (locale === 'ar' ? `الطلب #${order.id}` : `Order #${order.id}`),
      detail: order.product_variation?.name,
      date: order.created_at,
      value: formatPrice(order.total_price),
      ...ORDER_STATUS[deliveryStatusOf(order)],
    })),
    [activity, locale]
  );

  const payments = useMemo<ActivityItem[]>(
    () => (activity?.payments ?? []).map((payment: RawPayment) => ({
      key: `payment-${payment.id}`,
      direction: 'down',
      href: '/account-dashboard/my-payments',
      title: payment.credits_types?.title || (locale === 'ar' ? 'إضافة رصيد' : 'Credits top-up'),
      date: payment.created_at,
      value: formatPrice(payment.amount),
      ...PAYMENT_STATUS[rowStatusOf(payment.statuses_id)],
    })),
    [activity, locale]
  );

  const handleDatesChange = (dates: DateRange) => {
    setDateFilter(dates);
    setDisplayedItemsCount(ITEMS_PER_PAGE);
  };

  const handleFilterChange = (filter: ActivityFilter) => {
    setActiveFilter(filter);
    setDisplayedItemsCount(ITEMS_PER_PAGE);
  };

  const filteredItems = useMemo(() => {
    let items: ActivityItem[] = [];
    if (activeFilter === 'all') {
      items = [...orders, ...payments];
    } else if (activeFilter === 'purchased') {
      items = orders;
    } else if (activeFilter === 'received') {
      items = payments;
    }

    // Whole local days, and either end may be open.
    const { from, to } = dateFilter;
    const start = from ? new Date(from).setHours(0, 0, 0, 0) : -Infinity;
    const end = to ? new Date(to).setHours(23, 59, 59, 999) : Infinity;
    items = items.filter((item) => {
      const at = new Date(item.date).getTime();
      return at >= start && at <= end;
    });

    // Sort by date from newest to oldest
    return items.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [activeFilter, orders, payments, dateFilter]);

  const displayedItems = useMemo(() => {
    return filteredItems.slice(0, displayedItemsCount);
  }, [filteredItems, displayedItemsCount]);

  const labels = dashboardSettings?.dashboard_page_settings;
  const totals = [
    { key: 'purchases', label: labels?.total_purchases_label, value: profileData?.total_purchases },
    { key: 'received', label: labels?.received_amount_label, value: profileData?.received_amount },
  ];
  const money = (value?: string | number) =>
    isLoadingProfile ? (
      <Skeleton className="h-7 w-24" />
    ) : isProfileError || !profileData ? (
      locale === 'ar' ? 'غير متاح' : 'Not available'
    ) : (
      <bdi>{formatPrice(value)}</bdi>
    );
  const hasActivity = orders.length + payments.length > 0;

  return (
    <DashboardLayout>
      <div className="flex flex-col gap-6">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <PageTitle className="min-w-0">
              <bdi>{profileData?.username || (locale === 'ar' ? 'حسابي' : 'My account')}</bdi>
            </PageTitle>
            {profileData?.user_types?.slug && (
              <span className="rounded-full border border-gray-400 px-3 py-1 text-sm text-app-black dark:border-gray-500 dark:text-white">
                {profileData.user_types.title || 'Wholesale Account'}
              </span>
            )}
          </div>

          {/* What the customer can spend and how to add to it, then the two totals. */}
          <div className="flex w-full flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl bg-gray-100 p-4 dark:bg-white/5 sm:p-6">
              <dl>
                <dt className="font-semibold text-app-black dark:text-white">{labels?.balance_label}</dt>
                <dd className="mt-1 break-words text-[2rem] font-bold leading-tight text-app-black dark:text-white">{money(profileData?.credits_balance)}</dd>
              </dl>
              <Button href="/account-dashboard/add-credits" size="lg">{locale === 'ar' ? 'إضافة رصيد' : 'Add credits'}</Button>
            </div>
            <dl className="grid fit-cols-2 gap-3">
              {totals.map((total) => (
                <div key={total.key} className="rounded-xl border border-gray-200 p-4 dark:border-gray-700">
                  <dt className="text-sm text-gray-700 dark:text-gray-200">{total.label}</dt>
                  <dd className="mt-1 break-words text-lg font-semibold text-app-black dark:text-white">{money(total.value)}</dd>
                </div>
              ))}
            </dl>
            {isProfileError && (
              <div role="alert" className="flex flex-wrap items-center gap-3 text-app-red">
                <p>{locale === 'ar' ? 'تعذر تحميل رصيدك وإجمالياتك.' : 'Your balance and totals could not be loaded.'}</p>
                <Button variant="outline" className="min-h-[44px]" onClick={() => refetchProfile()}>
                  {locale === 'ar' ? 'إعادة المحاولة' : 'Try again'}
                </Button>
              </div>
            )}
          </div>

          <h2 className="-mb-2 text-xl font-bold text-app-black dark:text-white">{locale === 'ar' ? 'أحدث الحركات' : 'Latest activity'}</h2>

          {hasActivity && (
          <TransactionFilter
            dates={dateFilter}
            onDatesChange={handleDatesChange}
            filter={activeFilter}
            onFilterChange={handleFilterChange}
            fromLabel={labels?.from_label}
            toLabel={labels?.to_label}
            allTransfersLabel={labels?.all_transfers_label}
            receivedFilterLabel={labels?.received_filter_label}
            purchasedFilterLabel={labels?.purchased_filter_label}
          />
          )}

          {/* Orders and Payments List */}
          <div className="flex flex-col items-start p-0 gap-2 max-w-full w-full">
            {isLoading ? (
              <div role="status" aria-label={locale === 'ar' ? 'جارٍ التحميل' : 'Loading'} className="flex w-full flex-col gap-3">
                {[0, 1, 2].map((i) => <SkeletonRow key={i} />)}
              </div>
            ) : hasError ? (
              <div className="w-full">
                <ErrorState message={toMessage(activityError, locale)} onRetry={() => refetchActivity()} />
              </div>
            ) : (
              <>
                {!hasActivity ? (
                  <EmptyState
                    title={locale === 'ar' ? 'لا توجد طلبات أو دفعات بعد' : 'No orders or payments yet'}
                    action={{ label: locale === 'ar' ? 'تصفح المنتجات' : 'Browse products', href: '/categories' }}
                    className="w-full"
                  />
                ) : filteredItems.length === 0 && (
                  <EmptyState
                    title={locale === 'ar' ? 'لا توجد حركات تطابق اختيارك' : 'Nothing matches your filters'}
                    action={{
                      label: locale === 'ar' ? 'عرض الكل' : 'Show everything',
                      onClick: () => {
                        handleFilterChange('all');
                        handleDatesChange({ from: null, to: null });
                      },
                    }}
                    className="w-full"
                  />
                )}
                {displayedItems.map((item) => (
                  <Link
                    key={item.key}
                    href={item.href}
                    className="flex flex-row justify-between items-center p-3 pe-4 gap-2 w-full max-w-full min-h-[66px] rounded-xl bg-gray-100 hover:bg-gray-200 dark:bg-white/5 dark:hover:bg-white/10 transition-colors"
                  >
                    {/* Left Section - Icon, Title, Date */}
                    <div className="flex flex-row items-center p-0 gap-4 min-w-0 flex-1">
                      {/* Icon Circle */}
                      <div className="relative w-9 h-9 flex-shrink-0" aria-hidden="true">
                        <div className={`absolute w-9 h-9 rounded-full ${item.direction === 'up' ? 'bg-app-red' : 'bg-[#5FD568]'}`}></div>
                        <svg
                          width="24"
                          height="24"
                          viewBox="0 0 24 24"
                          fill="none"
                          className={`absolute start-[6px] top-[6px] ${item.direction === 'down' ? 'transform rotate-180' : ''}`}
                        >
                          <path
                            d="M12 5V19M12 5L5 12M12 5L19 12"
                            stroke="white"
                            strokeWidth="3"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                      </div>
                      {/* Title and Date */}
                      <div className="flex flex-col justify-center items-start p-0 gap-1 min-w-0">
                        <div className="flex flex-col sm:flex-row items-start sm:items-center p-0 gap-1 w-full">
                          <span className="font-normal text-base leading-[19px] text-[#070707] dark:text-white break-words min-w-0 max-w-full">
                            <bdi>{item.title}</bdi>
                          </span>
                          {item.detail && (
                            <>
                              <span className="hidden sm:block w-[1px] h-3 bg-app-red flex-shrink-0"></span>
                              <span className="font-normal text-base leading-[19px] text-[#070707] dark:text-white break-words min-w-0 max-w-full">
                                <bdi>{item.detail}</bdi>
                              </span>
                            </>
                          )}
                        </div>
                        <span className="font-normal text-xs leading-[14px] text-gray-600 dark:text-[#a0a0a0]">
                          <bdi>{formatDate(item.date)}</bdi>
                        </span>
                      </div>
                    </div>
                    {/* Right Section - Amount and Status. Only a finished row moved money for good,
                        so the amount is coloured there and neutral (or struck out) otherwise. */}
                    <div className="flex flex-col justify-center items-end gap-1 flex-shrink-0">
                      <span className={`font-normal text-base leading-[19px] text-end ${
                        item.state === 'rejected' ? 'line-through text-gray-600 dark:text-[#a0a0a0]'
                          : item.state === 'pending' ? 'text-[#070707] dark:text-white'
                            : item.direction === 'up' ? 'text-app-red' : STATUS_TEXT.done
                      }`}>
                        <bdi>{item.value}</bdi>
                      </span>
                      <span className={`font-semibold text-xs leading-[14px] text-end ${STATUS_TEXT[item.state]}`}>
                        {locale === 'ar' ? item.ar : item.en}
                      </span>
                    </div>
                  </Link>
                ))}

                <LoadMore
                  shown={displayedItems.length}
                  total={filteredItems.length}
                  loading={false}
                  onClick={() => setDisplayedItemsCount((shown) => shown + ITEMS_PER_PAGE)}
                  locale={locale}
                />
              </>
            )}
          </div>
      </div>

    </DashboardLayout>
  );
}