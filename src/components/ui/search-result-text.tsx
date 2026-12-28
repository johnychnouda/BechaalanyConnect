import React from 'react';
import { calmTitle } from '@/utils/calm-title';
import FromPrice, { FromPriceFields } from '@/components/ui/from-price';

export interface SearchProduct extends FromPriceFields {
  id: number;
  slug: string;
  name: string;
  full_path: { image: string | null };
  subcategory: { slug: string; title: string; category: { slug: string; title: string } };
}

/** Name, where it lives and what it costs. Shared with the header's search window. */
export default function SearchResultText({ product }: { product: SearchProduct }) {
  const place = [product.subcategory?.category?.title, product.subcategory?.title]
    .filter((title, i, all) => title && all.indexOf(title) === i)
    .map((title, i) => (i === 0 ? calmTitle(title) : title));

  return (
    <span className="flex min-w-0 flex-col text-start">
      <span className="font-medium dark:text-white"><bdi>{product.name}</bdi></span>
      {place.length > 0 && (
        <span className="text-sm text-gray-600 dark:text-gray-300">
          {place.map((title, i) => <React.Fragment key={title}>{i > 0 && ' / '}<bdi>{title}</bdi></React.Fragment>)}
        </span>
      )}
      <FromPrice product={product} className="text-sm text-gray-600 dark:text-gray-300" />
    </span>
  );
}
