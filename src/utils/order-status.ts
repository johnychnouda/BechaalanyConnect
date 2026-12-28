import type { ProcessedOrder } from '@/components/dashboard/orderRow';

/** What a status means for the customer's money: finished, still open, or given back. */
export type StatusTone = 'done' | 'pending' | 'rejected';
export type StatusWords = { state: StatusTone; en: string; ar: string };

/** Keyed by `delivery_status`. The same words on every page that shows an order. */
export const ORDER_STATUS: Record<'pending' | 'processing' | 'delivered' | 'rejected', StatusWords> = {
  delivered: { state: 'done', en: 'Delivered', ar: 'تم التسليم' },
  processing: { state: 'pending', en: 'Being delivered', ar: 'قيد التسليم' },
  pending: { state: 'pending', en: 'Under review', ar: 'قيد المراجعة' },
  rejected: { state: 'rejected', en: 'Rejected', ar: 'مرفوض' },
};

/** A top-up, by the row's status. */
export const PAYMENT_STATUS: Record<'accepted' | 'rejected' | 'pending', StatusWords> = {
  accepted: { state: 'done', en: 'Received', ar: 'تم الاستلام' },
  rejected: { state: 'rejected', en: 'Rejected', ar: 'مرفوض' },
  pending: { state: 'pending', en: 'Under review', ar: 'قيد المراجعة' },
};

/** `statuses_id` 1 is approved, 2 rejected; anything else is still open. */
export const rowStatusOf = (statusesId: number): 'accepted' | 'rejected' | 'pending' =>
  statusesId === 1 ? 'accepted' : statusesId === 2 ? 'rejected' : 'pending';

export const STATUS_TEXT: Record<StatusTone, string> = {
  done: 'text-green-800 dark:text-[#5FD568]',
  pending: 'text-orange-800 dark:text-orange-300',
  rejected: 'text-app-red',
};

/**
 * An approved order the supplier has not delivered yet is `pending` with `processing` set, so
 * that comes first.
 */
export const orderStatusOf = (order: Pick<ProcessedOrder, 'status' | 'processing'>): StatusWords =>
  order.processing
    ? ORDER_STATUS.processing
    : ORDER_STATUS[order.status === 'accepted' ? 'delivered' : order.status];

export function orderStatusLabel(order: Pick<ProcessedOrder, 'status' | 'processing'>, locale?: string): string {
  return orderStatusOf(order)[locale === 'ar' ? 'ar' : 'en'];
}
