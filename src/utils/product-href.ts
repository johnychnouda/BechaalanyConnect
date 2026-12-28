type Linked = {
  id: number | string;
  slug?: string;
  subcategory?: { slug?: string; category?: { slug?: string } | null } | null;
};

/** The product's own page, or the "not available" page when its place in the catalog is unknown. */
export function productHref(product: Linked): string {
  const category = product.subcategory?.category?.slug;
  const subcategory = product.subcategory?.slug;
  return category && subcategory && product.slug
    ? `/categories/${category}/${subcategory}/${product.slug}`
    : `/products/coming-soon?product=${encodeURIComponent(product.slug || String(product.id))}`;
}
