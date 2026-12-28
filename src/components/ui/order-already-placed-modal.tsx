import React from 'react';
import Modal from '@/components/ui/modal';
import { Button } from '@/components/ui/primitives/Button';

interface OrderAlreadyPlacedModalProps {
  isOpen: boolean;
  onClose: () => void;
  /** Opens the confirmation step again, for a customer who does want a second one. */
  onBuyAnother: () => void;
  orderId?: number;
  /** The earlier order was refused since, and its price was given back. */
  rejected?: boolean;
  locale?: string;
}

/**
 * The reply to an earlier try was lost, the customer bought again, and the server returned the
 * order it already had. Saying "Order placed successfully" here let someone who wanted a second
 * one believe they had bought it. Nothing was charged for this try, and buying another stays
 * their choice.
 */
export default function OrderAlreadyPlacedModal({
  isOpen,
  onClose,
  onBuyAnother,
  orderId,
  rejected = false,
  locale = 'en',
}: OrderAlreadyPlacedModalProps) {
  const isArabic = locale === 'ar';
  const number = orderId ? `#${orderId}` : '';

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isArabic ? 'طلبك مسجّل' : 'Already ordered'}
      closeLabel={isArabic ? 'إغلاق' : 'Close'}
      className="max-w-[420px]"
    >
      <p className="text-center text-app-black dark:text-white text-base mt-2 mb-6">
        {rejected ? (
          isArabic ? (
            <>
              محاولتك السابقة سُجّلت، وهذا هو الطلب <bdi dir="ltr">{number}</bdi>، لكنه رُفض وأُعيد المبلغ إلى رصيدك. لم يُخصم شيء الآن.
            </>
          ) : (
            `Your earlier try went through as order ${number}, but it was rejected and the price was returned to your balance. Nothing was charged now.`
          )
        ) : isArabic ? (
          <>
            محاولتك السابقة نجحت، وهذا هو الطلب <bdi dir="ltr">{number}</bdi>. دفعت مرة واحدة فقط، ولم يُخصم شيء الآن.
          </>
        ) : (
          `Your earlier try went through as order ${number}. You paid once, and nothing was charged now.`
        )}
      </p>
      <div className="w-full flex flex-col gap-2">
        <Button
          href={orderId ? `/account-dashboard/my-orders/${orderId}` : '/account-dashboard/my-orders'}
          fullWidth
          size="lg"
        >
          {isArabic ? 'عرض الطلب' : 'View order'}
        </Button>
        <Button type="button" variant="ghost" onClick={onBuyAnother} fullWidth>
          {isArabic ? 'شراء طلب آخر' : 'Buy another'}
        </Button>
      </div>
    </Modal>
  );
}
