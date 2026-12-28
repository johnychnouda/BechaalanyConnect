import React from 'react';
import { useRouter } from 'next/router';
import { EmptyState } from './primitives/EmptyState';

type Props = {
  /** What the visitor was looking for, when it is known. */
  name?: string;
  href?: string;
};

/** A category, subcategory or product page with nothing on sale: says so and leads back. */
export default function CatalogEmpty({ name, href = '/categories' }: Props) {
  const isArabic = useRouter().locale === 'ar';

  return (
    <EmptyState
      className="min-h-[35vh]"
      title={isArabic ? 'لا يوجد ما يمكن شراؤه هنا حاليًا' : 'Nothing to buy here right now'}
      description={
        name
          ? isArabic
            ? `«${name}» غير متوفر في الوقت الحالي. يمكنك تصفح بقية المنتجات.`
            : `“${name}” is not available at the moment. You can browse the other products.`
          : isArabic
            ? 'يمكنك تصفح بقية المنتجات.'
            : 'You can browse the other products.'
      }
      action={{ label: isArabic ? 'تصفح الفئات' : 'Browse categories', href }}
    />
  );
}
