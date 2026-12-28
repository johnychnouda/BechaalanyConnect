import React, { useState, useMemo } from "react";
import DashboardLayout from "@/components/ui/dashboard-layout";
import TransactionFilter, { type DateRange } from "@/components/general/TransactionFilter";
import { formatDate } from "@/utils/date";
import Link from "next/link";
import { Button } from "@/components/ui/primitives/Button";
import { Skeleton, SkeletonRow } from "@/components/ui/primitives/Skeleton";

import BackButton from "@/components/ui/back-button";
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

  const [activeFilter, setActiveFilter] = useState("all");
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

  const handleFilterChange = (filter: string) => {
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
  const summary = [
    { key: 'balance', label: labels?.balance_label, value: profileData?.credits_balance, tone: STATUS_TEXT.done },
    { key: 'purchases', label: labels?.total_purchases_label, value: profileData?.total_purchases, tone: 'text-app-red' },
    { key: 'received', label: labels?.received_amount_label, value: profileData?.received_amount, tone: STATUS_TEXT.done },
  ];

  return (
    <DashboardLayout>
      <div className="flex flex-col gap-6 md:gap-14">
        <div className="w-fit mb-2">
          <BackButton href="/" label={dashboardSettings?.dashboard_page_settings.homepage_button_label} />
        </div>
        {/* Content */}
        <>
          {/* Page Title & User Info */}
          <div className="flex flex-col items-start gap-1 relative">
            {/* Loading overlay for profile section */}

            <div className="flex flex-row items-center gap-2 flex-wrap">
              <h1 className="uppercase font-semibold text-2xl md:text-[36px] leading-tight text-app-red tracking-tight break-all">
                {profileData?.username || (locale === 'ar' ? 'حسابي' : 'My account')}
              </h1>
            </div>
            {/* Hide badge if user is not a business */}
            {
              (profileData?.user_types?.slug) && (
                <div className="flex flex-row items-center gap-2">
                  {/* VIP badge */}
                  <span className="flex flex-row justify-center items-center border border-app-red rounded-[20px] px-2 py-1 gap-1">
                    <span className="font-nunito font-medium text-[12px] leading-[16px] text-black dark:text-white">
                      {profileData?.user_types?.slug || ''}
                    </span>
                    <svg width="11" height="12" viewBox="0 0 11 12" fill="none" xmlns="http://www.w3.org/2000/svg">
                      <path d="M3.02494 2.01245C2.95107 2.01249 2.87857 2.03237 2.815 2.07C2.75144 2.10764 2.69915 2.16165 2.66359 2.2264L1.15109 4.9764C1.11123 5.04894 1.09411 5.13178 1.10196 5.21418C1.1098 5.29657 1.14225 5.3747 1.19509 5.4384L5.18259 10.2509C5.2213 10.2976 5.26983 10.3352 5.32473 10.361C5.37963 10.3868 5.43955 10.4002 5.50021 10.4002C5.56088 10.4002 5.6208 10.3868 5.6757 10.361C5.7306 10.3352 5.77913 10.2976 5.81784 10.2509L9.80534 5.4384C9.85818 5.3747 9.89063 5.29657 9.89847 5.21418C9.90632 5.13178 9.8892 5.04894 9.84934 4.9764L8.33684 2.2264C8.30124 2.16157 8.24886 2.1075 8.18519 2.06986C8.12152 2.03222 8.0489 2.01239 7.97494 2.01245H3.02494ZM2.28574 4.62495L3.26859 2.83745H4.09359L3.46769 4.62495H2.28574ZM3.37914 5.44995L4.44009 8.06135L2.27584 5.44995H3.37914ZM5.49389 8.4645L4.26959 5.44995H6.68189L5.49389 8.4645ZM4.34219 4.62495L4.96754 2.83745H6.03729L6.69564 4.62495H4.34219ZM7.57509 4.62495L6.91674 2.83745H7.73074L8.71414 4.62495H7.57509ZM7.56849 5.44995H8.72349L6.52074 8.10865L7.56849 5.44995Z" fill="#E73828" />
                    </svg>
                  </span>
                  <span className="font-nunito font-medium text-base md:text-[16px] leading-[22px] text-[#070707] dark:text-white">
                    {profileData?.user_types?.title || 'Wholesale Account'}
                  </span>
                </div>
              )
            }
          </div>

          {/* Summary: the balance across the top on phones, the two totals side by side under it */}
          <div className="flex w-full flex-col gap-4">
            <dl className="grid w-full grid-cols-2 gap-3 lg:grid-cols-3 lg:gap-4">
              {summary.map((card, i) => (
                <div
                  key={card.key}
                  className={`flex min-h-[88px] flex-col justify-center gap-2 rounded-[10px] bg-[rgba(7,7,7,0.1)] p-4 dark:bg-[rgba(255,255,255,0.1)] ${i === 0 ? 'col-span-2 lg:col-span-1' : ''}`}
                >
                  <dt className="font-semibold text-sm sm:text-base leading-tight text-[#070707] dark:text-white">{card.label}</dt>
                  <dd className={`font-semibold text-xl md:text-2xl leading-tight break-words ${isProfileError ? 'text-gray-700 dark:text-gray-200' : card.tone}`}>
                    {isLoadingProfile ? (
                      <Skeleton className="h-7 w-24" />
                    ) : isProfileError || !profileData ? (
                      locale === 'ar' ? 'غير متاح' : 'Not available'
                    ) : (
                      <bdi>{formatPrice(card.value)}</bdi>
                    )}
                  </dd>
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
            <div className="flex flex-wrap gap-3">
              <Button href="/account-dashboard/add-credits" className="min-h-[44px]">{locale === 'ar' ? 'إضافة رصيد' : 'Add credits'}</Button>
              <Button href="/account-dashboard/my-orders" variant="outline" className="min-h-[44px]">{locale === 'ar' ? 'طلباتي' : 'My orders'}</Button>
            </div>
          </div>

          <TransactionFilter
            dates={dateFilter}
            onDatesChange={handleDatesChange}
            filter={activeFilter}
            onFilterChange={handleFilterChange}
            fromLabel={dashboardSettings?.dashboard_page_settings.from_label}
            toLabel={dashboardSettings?.dashboard_page_settings.to_label}
            allTransfersLabel={dashboardSettings?.dashboard_page_settings.all_transfers_label}
            receivedFilterLabel={dashboardSettings?.dashboard_page_settings.received_filter_label}
            purchasedFilterLabel={dashboardSettings?.dashboard_page_settings.purchased_filter_label}
          />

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
                {filteredItems.length === 0 && (
                  <EmptyState
                    title={locale === 'en' ? 'No transactions found' : 'لا يوجد تحويلات'}
                    action={{
                      label: locale === 'en' ? 'Browse products' : 'تصفح المنتجات',
                      href: '/categories',
                    }}
                  />
                )}
                {displayedItems.map((item) => (
                  <Link
                    key={item.key}
                    href={item.href}
                    className="flex flex-row justify-between items-center p-3 pe-4 gap-2 w-full max-w-full min-h-[66px] bg-[rgba(7,7,7,0.05)] hover:bg-[rgba(7,7,7,0.1)] dark:bg-[rgba(255,255,255,0.05)] dark:hover:bg-[rgba(255,255,255,0.1)] rounded-[20px] md:rounded-[50.5px] transition-colors"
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
        </>

      </div>

    </DashboardLayout>
  );
}