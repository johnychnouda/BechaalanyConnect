import React, { useEffect, useState } from 'react';
import Modal from '@/components/ui/modal';
import { Button } from '@/components/ui/primitives/Button';
import { formatPrice } from '@/utils/money';

/** Longer than a double click, shorter than reading the summary. */
const ARM_DELAY_MS = 600;

interface ConfirmPurchaseModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  loading?: boolean;
  locale?: string;
  productName: string;
  variationName: string;
  /** What the customer typed for each input checkout asked for (a User ID, a
   *  phone or WhatsApp number, a link, …), exactly as it will be sent. Echoing
   *  it back is the one place a typo can still be caught before credits are
   *  spent on it. */
  recipientLines?: { label: string; value: string; /** numbers read left-to-right, also on the Arabic page */ ltr?: boolean }[];
  quantity: number;
  unitPrice: number;
  /** Coin Recharge: "25,000 Coins" and "1,000 Coins = $0.13" replace the
   *  Quantity / Unit price rows, whose per-coin unit price would read $0.00. */
  coinLabel?: string;
  coinRate?: string;
  /** A custom dollar amount is listed in recipientLines and has no quantity or unit price. */
  hideQuantity?: boolean;
  total: number;
  /** null while the balance is not known: no figure is better than one counted from zero. */
  currentBalance: number | null;
}

/**
 * Buying used to spend credits on one click, against a hand-typed phone
 * number or user ID, with nothing shown back to the customer to check before
 * the charge went through. A typo in the recipient field was unrecoverable.
 * This is the review step: everything that's about to be sent, plus the
 * resulting balance, with an explicit Confirm.
 */
export default function ConfirmPurchaseModal({
  isOpen,
  onClose,
  onConfirm,
  loading,
  locale = 'en',
  productName,
  variationName,
  recipientLines = [],
  quantity,
  unitPrice,
  coinLabel,
  coinRate,
  hideQuantity,
  total,
  currentBalance,
}: ConfirmPurchaseModalProps) {
  const isArabic = locale === 'ar';

  // "Confirm purchase" can open right under the pointer that opened this step ("Buy another"),
  // so the second click of a double click would buy unread. The button is dimmed until then.
  const [armed, setArmed] = useState(false);
  useEffect(() => {
    if (!isOpen) return;
    const timer = setTimeout(() => setArmed(true), ARM_DELAY_MS);
    return () => {
      clearTimeout(timer);
      setArmed(false);
    };
  }, [isOpen]);

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isArabic ? 'تأكيد الشراء' : 'Confirm your order'}
      closeLabel={isArabic ? 'إغلاق' : 'Close'}
      className="max-w-[420px]"
    >
      <div className="w-full flex flex-col gap-3 text-sm">
        <Row label={isArabic ? 'المنتج' : 'Product'} value={productName} />
        <Row label={isArabic ? 'الفئة' : 'Variation'} value={variationName} />
        {recipientLines.map((line) => (
          <Row key={line.label} label={line.label} value={line.value} emphasize ltr={line.ltr} />
        ))}
        {hideQuantity ? null : coinLabel ? (
          <>
            <Row label={isArabic ? 'الكمية' : 'Amount'} value={coinLabel} emphasize />
            {coinRate && <Row label={isArabic ? 'السعر' : 'Rate'} value={coinRate} />}
          </>
        ) : (
          <>
            <Row label={isArabic ? 'الكمية' : 'Quantity'} value={String(quantity)} />
            <Row label={isArabic ? 'سعر الوحدة' : 'Unit price'} value={formatPrice(unitPrice)} />
          </>
        )}

        <div className="border-t border-app-black/10 dark:border-white/10 my-1" />

        <Row
          label={isArabic ? 'الإجمالي' : 'Total'}
          value={formatPrice(total)}
          bold
        />
        {currentBalance !== null && (
          <Row
            label={isArabic ? 'الرصيد بعد الشراء' : 'Balance after purchase'}
            value={formatPrice(currentBalance - total)}
          />
        )}
      </div>

      {recipientLines.length > 0 && (
        <p className="w-full text-xs text-gray-600 dark:text-gray-400 mt-3 text-center">
          {isArabic
            ? 'يرجى التأكد من صحة المستلم أعلاه. لا يمكن التراجع عن الطلب بعد الإرسال.'
            : "Double-check the recipient above. This can't be undone once submitted."}
        </p>
      )}

      <div className="w-full flex flex-col gap-2 mt-4">
        <Button type="button" onClick={() => armed && onConfirm()} aria-disabled={!armed || undefined} loading={loading} fullWidth size="lg">
          {isArabic ? 'تأكيد وشراء' : 'Confirm purchase'}
        </Button>
        <Button type="button" variant="ghost" onClick={onClose} disabled={loading} fullWidth>
          {isArabic ? 'إلغاء' : 'Cancel'}
        </Button>
      </div>
    </Modal>
  );
}

function Row({ label, value, bold, emphasize, ltr }: { label: string; value: string; bold?: boolean; emphasize?: boolean; ltr?: boolean }) {
  return (
    <div className="flex justify-between items-baseline gap-3">
      <span className="shrink-0 max-w-[50%] text-gray-600 dark:text-gray-400">{label}</span>
      <span
        className={
          emphasize
            ? 'font-semibold text-app-red min-w-0 text-end [overflow-wrap:anywhere]'
            : bold
            ? 'font-bold text-app-black dark:text-white'
            : 'text-app-black dark:text-white min-w-0 text-end [overflow-wrap:anywhere]'
        }
      >
        <bdi dir={ltr ? 'ltr' : 'auto'}>{value}</bdi>
      </span>
    </div>
  );
}
