import type { ProcessedOrder } from '@/components/dashboard/orderRow';

const LABELS = {
  delivered: { en: 'Delivered', ar: 'تم التسليم' },
  delivering: { en: 'Being delivered', ar: 'قيد التسليم' },
  review: { en: 'Under review', ar: 'قيد المراجعة' },
  rejected: { en: 'Rejected', ar: 'مرفوض' },
};

/**
 * What the customer reads for an order's state, on the receipt and in its PDF. An approved
 * order the supplier has not delivered yet is `pending` with `processing` set, so that
 * comes first.
 */
export function orderStatusLabel(order: Pick<ProcessedOrder, 'status' | 'processing'>, locale?: string): string {
  const label = order.processing
    ? LABELS.delivering
    : order.status === 'accepted'
    ? LABELS.delivered
    : order.status === 'rejected'
    ? LABELS.rejected
    : LABELS.review;
  return label[locale === 'ar' ? 'ar' : 'en'];
}
