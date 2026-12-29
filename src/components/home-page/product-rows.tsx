import React from "react";
import Product from "@/components/products/product";
import SectionHeading from "@/components/home-page/section-heading";
import type { ProductType } from "@/types/HomeData.type";
import { calmTitle } from "@/utils/calm-title";

const MAX_PER_ROW = 4;

/** The products picked in the CMS after the popular ones, one panel per category. */
export default function ProductRows({ products }: { products: ProductType[] }) {
  const rows = new Map<string, ProductType[]>();
  for (const product of products) {
    const slug = product.subcategory?.category?.slug;
    if (!slug) continue;
    rows.set(slug, [...(rows.get(slug) ?? []), product].slice(0, MAX_PER_ROW));
  }
  if (rows.size === 0) return null;

  // One or two products fill a line of their own. The others stand two panels side by side,
  // and an odd one out takes the whole width.
  const isShort = (items: ProductType[]) => items.length <= 2;
  const tall = [...rows].filter(([, items]) => !isShort(items)).map(([slug]) => slug);
  const oddOneOut = tall.length % 2 ? tall[tall.length - 1] : null;

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {[...rows].map(([slug, items]) => {
        const wide = isShort(items) || slug === oddOneOut;
        return (
          <section
            key={slug}
            className={`min-w-0 rounded-2xl bg-neutral-50 p-4 dark:bg-white/5 sm:p-6 ${wide ? "lg:col-span-2" : ""}`}
          >
            <SectionHeading
              title={calmTitle(items[0].subcategory.category.title)}
              href={`/categories/${slug}`}
              size="sm"
            />
            <div className={`mt-4 grid fit-cols-2 gap-4 ${slug === oddOneOut ? "lg:fit-cols-4" : ""} ${items.length === 1 ? "lg:grid-cols-1" : ""}`}>
              {items.map((product) => (
                <Product
                  key={product.id}
                  product={product}
                  className={isShort(items) ? "md:max-lg:!aspect-[3/1]" : undefined}
                  boxed={isShort(items)}
                />
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}
