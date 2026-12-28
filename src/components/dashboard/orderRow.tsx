import React, { useState } from 'react'
import { formatDate } from "@/utils/date";
import { generateOrderReceiptFromProcessedOrder } from "@/utils/pdf-generator";
import Link from 'next/link';
import { useRouter } from 'next/router';
import ReceiptPreviewModal from '@/components/ui/receipt-preview-modal';
import { orderStatusOf, STATUS_TEXT } from '@/utils/order-status';
import OrderCodes from '@/components/ui/order-codes';

export interface ProcessedOrder {
  id: number;
  status: 'accepted' | 'rejected' | 'pending';
  // Approved, and the supplier is still delivering it (shown as in progress, not as review).
  processing?: boolean;
  title: string;
  value: string;
  date: string;
  quantity: number;
  recipient_info: string;
  code?: string;
  Customer?: {
    username: string;
    email: string;
    phone_number: string;
    country?: string;
    business_location?: string;
    business_name?: string;
  }
}

const statusMeta = {
  accepted: {
    color: "#5FD568", icon: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="12" fill="#5FD568" /><path d="M7 13.5L11 17L17 11" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
    )
  },
  rejected: {
    color: "#E73828", icon: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="12" fill="#E73828" /><path d="M8 8L16 16M16 8L8 16" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
    )
  },
  pending: {
    color: "#FB923C", icon: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="12" fill="#FB923C" /><path d="M12 7V12L15 14" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
    )
  },
};

function OrderRow({ order }: { order: ProcessedOrder }) {
  const meta = statusMeta[order.status];
  const status = orderStatusOf(order);
  const router = useRouter();
  const { locale } = router;
  const [isExporting, setIsExporting] = useState(false);
  const [showPreview, setShowPreview] = useState(false);


  const handlePreview = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    setShowPreview(true);
  };

  const handleDownload = async () => {
    if (isExporting) return;

    setIsExporting(true);
    try {
      await generateOrderReceiptFromProcessedOrder(order, locale);
      setShowPreview(false); // Close modal after successful download
    } catch (error) {
      console.error('Error generating PDF:', error);
      // You could add a toast notification here
    } finally {
      setIsExporting(false);
    }
  };

  const goToDetail = () => {
    router.push(`/account-dashboard/my-orders/${order.id}`);
  };

  return (
    <>
      <div
        className="flex flex-row flex-wrap justify-between items-center p-[12px_16px] gap-[10px] w-full bg-[rgba(7,7,7,0.05)] rounded-[20px] mb-2 cursor-pointer hover:bg-[rgba(7,7,7,0.08)] dark:hover:bg-white/5 transition-colors"
        // The whole row opens the order for a mouse; the title is the link for the keyboard
        // and screen readers, so the row holds no button inside a button.
        onClick={goToDetail}
      >
        {/* Left Section - Icon, Title, Date */}
        <div className="flex flex-row items-start md:items-center p-0 gap-4 ">
          {/* Icon Circle */}
          <div className="relative w-9 h-9 shrink-0" aria-hidden="true">
            <div className={`absolute w-9 h-9 rounded-full`} style={{ background: meta.color }}></div>
            <span className="absolute start-[6px] top-[6px]">{meta.icon}</span>
          </div>
          {/* Title and Date */}

          <div className="flex flex-col justify-center items-start p-0 gap-1">
            <div className="flex flex-col md:flex-row flex-wrap items-start md:items-center p-0 gap-1 text-wrap">
              <Link
                href={`/account-dashboard/my-orders/${order.id}`}
                onClick={(e) => e.stopPropagation()}
                className="font-normal text-base leading-[19px] text-[#070707] dark:text-white"
              >
                <bdi>{order.title.split(' | ')[0]}</bdi>
              </Link>
              {order.title.includes(' | ') && (
                <>
                  <span className="hidden md:block w-[1px] h-3 bg-app-red"></span>
                  <span className="font-normal text-base leading-[19px] text-[#070707] dark:text-white">
                    <bdi>{order.title.split(' | ')[1]}</bdi>
                  </span>
                </>
              )}
            </div>
            {
              order?.status === 'accepted' && order?.code && (
                <div onClick={(e) => e.stopPropagation()}>
                  <OrderCodes
                    htmlContent={order.code}
                    className="text-xs font-normal mt-3"
                    locale={locale || 'en'}
                  />
                </div>
              )
            }
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className={`text-sm font-semibold ${STATUS_TEXT[status.state]}`}>{status[locale === 'ar' ? 'ar' : 'en']}</span>
              <span className="font-normal text-xs leading-[14px] text-gray-600 dark:text-gray-300">
                <bdi>{formatDate(order.date)}</bdi>
              </span>
            </div>

            <div className="block sm:hidden">

              <div className="flex flex-row justify-end items-center gap-3">
                {/* Price */}
                <div className="h-[19px] font-normal text-base leading-[19px] text-[#070707] dark:text-white text-end">
                  {order.value}
                </div>
                {/* Export PDF Button */}
                <button
                  onClick={handlePreview}
                  className="flex min-h-[44px] min-w-[44px] items-center justify-center gap-2 px-3 py-1.5 bg-app-red hover:bg-app-red-hover text-white rounded-lg transition-all duration-200 shadow-sm hover:shadow-md"
                  type="button"
                  aria-label={locale === 'ar' ? `فاتورة الطلب ${order.id}` : `Receipt for order ${order.id}`}
                  title={locale === 'ar' ? 'معاينة الفاتورة قبل التحميل' : 'Preview the receipt before downloading it'}
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                    <polyline points="14,2 14,8 20,8" />
                    <path d="M12 15v-6M9 12l3 3 3-3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                  <span className="hidden md:block text-xs font-medium">
                    {locale === 'en' ? 'Receipt' : 'الفاتورة'}
                  </span>
                </button>
              </div>
            </div>

          </div>
        </div>

        {/* Right Section - Price and Export Button */}
        <div className="hidden flex-row justify-end items-center gap-3 sm:flex">
          {/* Price */}
          <div className="h-[19px] font-normal text-base leading-[19px] text-[#070707] dark:text-white text-end">
            {order.value}
          </div>
          {/* Export PDF Button */}
          <button
            onClick={handlePreview}
            className="flex min-h-[44px] min-w-[44px] items-center justify-center gap-2 px-3 py-1.5 bg-app-red hover:bg-app-red-hover text-white rounded-lg transition-all duration-200 shadow-sm hover:shadow-md"
            type="button"
            aria-label={locale === 'ar' ? `فاتورة الطلب ${order.id}` : `Receipt for order ${order.id}`}
            title={locale === 'ar' ? 'معاينة الفاتورة قبل التحميل' : 'Preview the receipt before downloading it'}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
              <polyline points="14,2 14,8 20,8" />
              <path d="M12 15v-6M9 12l3 3 3-3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <span className="hidden md:block text-xs font-medium">
              {locale === 'en' ? 'Receipt' : 'الفاتورة'}
            </span>
          </button>
        </div>
      </div>

      {/* Receipt Preview Modal */}
      <ReceiptPreviewModal
        isOpen={showPreview}
        onClose={() => setShowPreview(false)}
        order={order}
        onDownload={handleDownload}
        isDownloading={isExporting}
        locale={locale}
      />
    </>
  );
}

export default OrderRow
