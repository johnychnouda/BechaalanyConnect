import React, { useState } from "react";
import DashboardLayout from "@/components/ui/dashboard-layout";
import BackButton from "@/components/ui/back-button";
import PaymentRow from "@/components/dashboard/paymentRow";
import StatusTabs, { type StatusTab } from "@/components/dashboard/statusTabs";
import LoadMore from "@/components/dashboard/loadMore";
import { EmptyState } from "@/components/ui/primitives/EmptyState";
import { ErrorState } from "@/components/ui/primitives/ErrorState";
import { SkeletonRow } from "@/components/ui/primitives/Skeleton";
import { useGlobalContext } from "@/context/GlobalContext";
import { useLanguage } from "@/hooks/use-language";
import { usePagedList } from "@/hooks/use-paged-list";
import { fetchUserPayments } from "@/services/api.service";
import { toMessage } from "@/utils/error-message";
import { formatPrice } from "@/utils/money";
import { rowStatusOf } from "@/utils/order-status";

const PAGE_SIZE = 10;

type Payment = {
  id: number;
  statuses_id: number;
  // Null when the payment method was removed.
  credits_types?: { title?: string } | null;
  amount: string | number;
  created_at: string;
  full_path?: { receipt_image?: string } | null;
  rejected_reason?: string | null;
};

export default function MyPayments() {
  const { dashboardSettings, generalData } = useGlobalContext();
  const { locale } = useLanguage();
  const isArabic = locale === 'ar';
  const labels = dashboardSettings?.dashboard_page_settings;
  const [tab, setTab] = useState<StatusTab>('all');
  const [expandedId, setExpandedId] = useState<number | null>(null);

  // The API filters, so every tab reaches all of its payments.
  const list = usePagedList<Payment>(
    async (page, limit) => {
      const reply = await fetchUserPayments(locale, page, limit, tab === 'all' ? undefined : tab);
      return { items: reply.credits ?? [], total: reply.total ?? 0 };
    },
    `${locale}:${tab}`,
    PAGE_SIZE
  );

  return (
    <DashboardLayout>
      <div className="flex flex-col gap-6">
        <div className="w-fit">
          <BackButton label={generalData?.settings?.back_button_label} />
        </div>
        <h1 className="text-app-red text-[clamp(24px,5vw,36px)] font-semibold leading-tight uppercase tracking-tight">
          {labels?.my_payments_page_title || (locale === "ar" ? "مدفوعاتي" : "My payments")}
        </h1>
        <div className="w-full border-b border-black/10 pb-6 dark:border-white/10">
          <StatusTabs
            value={tab}
            onChange={setTab}
            label={isArabic ? 'تصفية الدفعات حسب الحالة' : 'Filter payments by status'}
            labels={{
              all: labels?.all_payments_label,
              accepted: labels?.accepted_label,
              rejected: labels?.rejected_label,
              pending: labels?.pending_label,
            }}
          />
        </div>

        {list.loading ? (
          <div role="status" aria-label={isArabic ? 'جارٍ تحميل الدفعات' : 'Loading payments'} className="flex w-full flex-col gap-4">
            {[0, 1, 2].map((i) => <SkeletonRow key={i} />)}
          </div>
        ) : list.error && list.items.length === 0 ? (
          <ErrorState message={toMessage(list.error, locale)} onRetry={list.reload} />
        ) : list.items.length === 0 ? (
          tab === 'all' ? (
            <EmptyState
              title={isArabic ? 'لا توجد دفعات بعد' : 'No payments yet'}
              action={{ label: isArabic ? 'إضافة رصيد' : 'Add credits', href: '/account-dashboard/add-credits' }}
            />
          ) : (
            <EmptyState
              title={isArabic ? 'لا توجد دفعات بهذه الحالة' : 'No payments with this status'}
              action={{ label: isArabic ? 'عرض كل الدفعات' : 'Show all payments', onClick: () => setTab('all') }}
            />
          )
        ) : (
          <div className="flex w-full flex-col">
            {list.items.map((payment) => (
              <PaymentRow
                key={payment.id}
                payment={{
                  id: payment.id,
                  status: rowStatusOf(payment.statuses_id),
                  title: payment.credits_types?.title ?? (isArabic ? 'إضافة رصيد' : 'Credits top-up'),
                  value: formatPrice(payment.amount),
                  date: payment.created_at,
                  screenshot: payment.full_path?.receipt_image || null,
                  rejected_reason: payment.rejected_reason || null,
                }}
                expanded={expandedId === payment.id}
                onToggle={() => setExpandedId(expandedId === payment.id ? null : payment.id)}
                locale={locale}
              />
            ))}
            {Boolean(list.error) && <p role="alert" className="text-center text-app-red">{toMessage(list.error, locale)}</p>}
            <LoadMore shown={list.items.length} total={list.total} loading={list.loadingMore} onClick={list.loadMore} locale={locale} />
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
