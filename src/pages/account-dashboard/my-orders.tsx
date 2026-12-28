import React, { useEffect, useMemo, useState } from "react";
import { ArrowPathIcon } from "@heroicons/react/24/outline";
import DashboardLayout from "@/components/ui/dashboard-layout";
import BackButton from "@/components/ui/back-button";
import OrderRow from "@/components/dashboard/orderRow";
import StatusTabs, { type StatusTab } from "@/components/dashboard/statusTabs";
import LoadMore from "@/components/dashboard/loadMore";
import { Button } from "@/components/ui/primitives/Button";
import { ErrorState } from "@/components/ui/primitives/ErrorState";
import { EmptyState } from "@/components/ui/primitives/EmptyState";
import { SkeletonRow } from "@/components/ui/primitives/Skeleton";
import { Order } from "@/context/AuthContext";
import { useGlobalContext } from "@/context/GlobalContext";
import { useLanguage } from "@/hooks/use-language";
import { usePagedList } from "@/hooks/use-paged-list";
import { fetchUserOrders } from "@/services/api.service";
import { toMessage } from "@/utils/error-message";
import { toProcessedOrder } from "@/utils/order";

const PAGE_SIZE = 10;
const REFRESH_EVERY_MS = 3 * 60 * 1000;

export default function MyOrders() {
  const { dashboardSettings, generalData, setRefreshOrdersCallback } = useGlobalContext();
  const { locale } = useLanguage();
  const isArabic = locale === 'ar';
  const labels = dashboardSettings?.dashboard_page_settings;
  const [tab, setTab] = useState<StatusTab>('all');

  // The API filters, so every tab reaches all of its orders, not only the ones already loaded.
  // The locale is part of the key because product names are translated by the API.
  const list = usePagedList<Order>(
    async (page, limit) => {
      const reply = await fetchUserOrders(locale, page, limit, tab === 'all' ? undefined : tab);
      return { items: reply.orders ?? [], total: reply.total ?? 0 };
    },
    `${locale}:${tab}`,
    PAGE_SIZE
  );
  const { refresh } = list;

  // A status notification refreshes the list through this.
  useEffect(() => setRefreshOrdersCallback(refresh), [setRefreshOrdersCallback, refresh]);

  useEffect(() => {
    const timer = setInterval(refresh, REFRESH_EVERY_MS);
    return () => clearInterval(timer);
  }, [refresh]);

  const orders = useMemo(() => list.items.map((order) => toProcessedOrder(order, locale)), [list.items, locale]);

  return (
    <DashboardLayout>
      <div className="flex flex-col gap-6">
        <div className="w-fit">
          <BackButton label={generalData?.settings?.back_button_label} />
        </div>
        <h1 className="text-app-red text-[clamp(24px,5vw,36px)] font-semibold leading-tight uppercase tracking-tight">
          {labels?.my_orders_page_title || (locale === "ar" ? "طلباتي" : "My orders")}
        </h1>
        <div className="flex w-full flex-col items-start gap-4 border-b border-black/10 pb-6 dark:border-white/10 lg:flex-row lg:items-center lg:justify-between">
          <StatusTabs
            value={tab}
            onChange={setTab}
            label={isArabic ? 'تصفية الطلبات حسب الحالة' : 'Filter orders by status'}
            labels={{
              all: isArabic ? 'كل الطلبات' : 'All orders',
              accepted: labels?.accepted_label,
              rejected: labels?.rejected_label,
              pending: labels?.pending_label,
            }}
          />
          <Button
            variant="outline"
            className="min-h-[44px]"
            loading={list.refreshing}
            // After a failed load there is nothing to refresh: load again.
            onClick={() => (list.error ? list.reload() : refresh())}
          >
            <ArrowPathIcon className="h-4 w-4" aria-hidden="true" />
            {labels?.refresh_order_button}
          </Button>
        </div>
      </div>

      <div className="flex w-full flex-col gap-2">
        {list.loading ? (
          <div role="status" aria-label={isArabic ? 'جارٍ تحميل الطلبات' : 'Loading orders'} className="flex flex-col gap-3">
            {[0, 1, 2].map((i) => <SkeletonRow key={i} />)}
          </div>
        ) : list.error && orders.length === 0 ? (
          <ErrorState message={toMessage(list.error, locale)} onRetry={list.reload} />
        ) : orders.length === 0 ? (
          tab === 'all' ? (
            <EmptyState
              title={isArabic ? 'لا توجد طلبات بعد' : 'No orders yet'}
              action={{ label: isArabic ? 'تصفح المنتجات' : 'Browse products', href: '/categories' }}
            />
          ) : (
            <EmptyState
              title={isArabic ? 'لا توجد طلبات بهذه الحالة' : 'No orders with this status'}
              action={{ label: isArabic ? 'عرض كل الطلبات' : 'Show all orders', onClick: () => setTab('all') }}
            />
          )
        ) : (
          <>
            {orders.map((order) => <OrderRow key={order.id} order={order} />)}
            {Boolean(list.error) && <p role="alert" className="text-center text-app-red">{toMessage(list.error, locale)}</p>}
            <LoadMore shown={orders.length} total={list.total} loading={list.loadingMore} onClick={list.loadMore} locale={locale} />
          </>
        )}
      </div>
    </DashboardLayout>
  );
}
