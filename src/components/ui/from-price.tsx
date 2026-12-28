import { useRouter } from 'next/router';
import { useAuth } from '@/context/AuthContext';
import { formatPrice } from '@/utils/money';

/** What a listing carries about price: the least this viewer can pay, already for their type. */
export type FromPriceFields = {
  from_price?: number | string | null;
  /** Set when the quantity is typed: `from_price` then buys this many units. */
  from_price_unit?: number | null;
  from_price_unit_label?: string | null;
};

/**
 * "From $2.9 per 1,000", or nothing when there is no price to quote. A signed-in customer who
 * is not approved yet sees none, as the product page blurs its prices for them.
 */
export default function FromPrice({ product, className }: { product: FromPriceFields; className?: string }) {
  const { locale } = useRouter();
  const { user, isApproved } = useAuth();
  if (!Number(product.from_price) || (user && !isApproved)) return null;

  const isArabic = locale === 'ar';
  const unit = Number(product.from_price_unit) || 0;
  const per = unit > 1 ? `${unit.toLocaleString('en-US')} ${product.from_price_unit_label ?? ''}`.trim() : '';

  return (
    <span className={className}>
      {isArabic ? 'ابتداءً من ' : 'From '}
      <bdi dir="ltr" className="font-bold text-app-red">{formatPrice(product.from_price)}</bdi>
      {per && <> {isArabic ? 'لكل' : 'per'} <bdi>{per}</bdi></>}
    </span>
  );
}
