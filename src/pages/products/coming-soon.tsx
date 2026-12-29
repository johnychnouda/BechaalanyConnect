import React from "react";
import { useRouter } from "next/router";
import CatalogEmpty from "@/components/ui/catalog-empty";
import BackButton from "@/components/ui/back-button";

/** "free-fire-100-65f1c0a2b3d4e" → "Free fire 100": the address carries a slug, not a name. */
function nameFromSlug(slug: string): string {
  const words = slug.replace(/-[0-9a-f]{12,}$/i, '').replace(/[-_]+/g, ' ').trim();
  // A bare id says nothing to a customer.
  return /^\d*$/.test(words) ? '' : words.charAt(0).toUpperCase() + words.slice(1);
}

export default function ProductComingSoon() {
  const { query: { product }, locale } = useRouter();
  const name = typeof product === 'string' ? nameFromSlug(product) : '';

  return (
    <div className="container site-width md:max-lg:px-4 py-8">
      <BackButton href="/categories" className="mb-4" />
      <h1 className="text-2xl font-bold text-app-black dark:text-white">
        {name || (locale === 'ar' ? 'المنتج غير متوفر' : 'Product not available')}
      </h1>
      <CatalogEmpty name={name || undefined} />
    </div>
  );
}
