import React, { useEffect } from 'react';
import { useRouter } from 'next/router';
import { type GetServerSideProps } from 'next';
import CatalogEmpty from '@/components/ui/catalog-empty';
import type { FromPriceFields } from '@/components/ui/from-price';
import Breadcrumb from '@/components/ui/breadcrumb';
import Card from '@/components/ui/card';
import { fetchProductsData } from '@/services/api.service';
import { useGlobalContext } from '@/context/GlobalContext';
import CardSkeleton from '@/components/ui/card-skeleton';
import SeoHead from '@/components/ui/SeoHead';
import { useLanguage } from '@/hooks/use-language';
import { catalogKey, useCatalogData, type CatalogProps } from '@/hooks/use-catalog-data';
import { loadCatalog } from '@/lib/server-catalog';
import NotFound from '@/pages/404';
import { withSiteName } from '@/constants/page-seo';
import { isolate } from '@/utils/bidi';
import { calmTitle } from '@/utils/calm-title';
import BackButton from '@/components/ui/back-button';
import { ErrorState } from '@/components/ui/primitives/ErrorState';
import { EmptyState } from '@/components/ui/primitives/EmptyState';
import { Input } from '@/components/ui/primitives/Input';
import Pagination from '@/components/ui/pagination';
import { MagnifyingGlassIcon } from '@heroicons/react/24/outline';
import { useListSearchPagination } from '@/hooks/use-list-search-pagination';

interface Product extends FromPriceFields {
  id: string;
  name: string;
  slug: string;
  full_path: {
    image: string | null;
  };
  price: number;
  description: string;
}

interface SubcategoryData {
  products: Product[];
  category: string;
  subcategory: string;
  show_products_in_category?: boolean;
}

const SEARCH_FROM = 8;

// A constant, so an empty list is the same list on every render.
const NO_PRODUCTS: Product[] = [];

const SubCategoryPage: React.FC<CatalogProps<SubcategoryData>> = ({ ssr }) => {
  const router = useRouter();
  const categorySlug = String(router.query.category ?? '');
  const subcategorySlug = String(router.query.subcategory ?? '');
  const { generalData } = useGlobalContext();
  const { locale } = useLanguage();

  const { data, error, notFound, isLoading, reload } = useCatalogData<SubcategoryData>(
    ssr,
    categorySlug && subcategorySlug ? `/${locale}${catalogKey(categorySlug, subcategorySlug)}` : '',
    () => fetchProductsData(locale, categorySlug, subcategorySlug)
  );
  const products = data?.products ?? NO_PRODUCTS;
  const currentCategory = calmTitle(data?.category ?? '');
  const currentSubcategory = data?.subcategory ?? '';

  // The same redirects as getServerSideProps below, for data that was loaded here instead.
  const redirectTo = data ? redirectFor(data, categorySlug, subcategorySlug) : null;
  useEffect(() => {
    if (redirectTo) router.replace(redirectTo);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [redirectTo]);

  // Same search + ?page= pagination as the category page.
  const {
    searchQuery,
    setSearchQuery,
    filteredItems,
    paginatedItems,
    currentPage,
    totalPages,
    goToPage,
  } = useListSearchPagination(products, product => product.name, {
    isLoading,
    resetKey: subcategorySlug,
  });

  // After all hooks.
  if (notFound) return <NotFound />;

  const breadcrumbItems = [
    { label: generalData?.settings?.homepage_label || '', href: '/' },
    { label: generalData?.settings?.categories_label || '', href: '/categories' },
    { label: currentCategory, href: `/categories/${categorySlug}` },
    { label: currentSubcategory },
  ];

  return (
    <div className="mx-auto w-full max-w-[1440px] px-4 pb-16 pt-6 md:px-12">
      {data && (
        <SeoHead
          seo={{
            title: withSiteName(currentSubcategory, locale),
            description:
              locale === 'ar'
                ? `تصفّح ${isolate(currentSubcategory)} ضمن ${isolate(currentCategory)} على بشعلاني كونكت`
                : `Browse ${currentSubcategory} in ${currentCategory} on Bechaalany Connect`,
            og: { image: generalData?.settings?.full_path?.logo },
          }}
        />
      )}
      <Breadcrumb items={breadcrumbItems} />

      {!isLoading && !error && (
        <h1 className="mb-6 text-[26px] sm:text-[32px] font-bold leading-tight text-app-black dark:text-white">
          {currentSubcategory}
        </h1>
      )}
      {isLoading ? (
        <div className="grid grid-cols-2 gap-x-4 gap-y-6 sm:gap-x-6 md:grid-cols-3 lg:grid-cols-4 py-8">
          {[...Array(4)].map((_, i) => (
            <CardSkeleton key={i} />
          ))}
        </div>
      ) : error ? (
        /* Was set but never rendered — a failed fetch fell through to the
           `products.length > 0` check below and rendered <ComingSoon>,
           exactly like the parent category page's same bug. */
        <div>
          <BackButton href={`/categories/${categorySlug}`} className="mb-4" label={generalData?.settings.back_button_label || ''} />
          <ErrorState
            message={locale === 'ar' ? 'تعذر تحميل المنتجات' : 'Failed to load these products'}
            onRetry={reload}
            retryLabel={locale === 'ar' ? 'إعادة المحاولة' : 'Try again'}
          />
        </div>
      ) : redirectTo ? null : products.length > 0 ? (
        <div>
          {/* A handful of items needs no search box. */}
          {(products.length > SEARCH_FROM || searchQuery) && (
            <div className="relative mb-6 max-w-md">
              <MagnifyingGlassIcon
                className="w-5 h-5 absolute top-1/2 -translate-y-1/2 start-4 text-gray-500 dark:text-gray-400 pointer-events-none"
                aria-hidden="true"
              />
              <Input
                type="search"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder={
                  locale === 'ar'
                    ? `ابحث في ${currentSubcategory}...`
                    : `Search in ${currentSubcategory}...`
                }
                aria-label={locale === 'ar' ? 'بحث' : 'Search'}
                className="ps-11"
              />
            </div>
          )}
          {filteredItems.length === 0 ? (
            <EmptyState
              icon={<MagnifyingGlassIcon className="w-10 h-10" />}
              title={
                locale === 'ar'
                  ? `لا توجد نتائج لـ "${searchQuery}"`
                  : `No results for "${searchQuery}"`
              }
              action={{
                label: locale === 'ar' ? 'مسح البحث' : 'Clear search',
                onClick: () => setSearchQuery(''),
                variant: 'outline',
              }}
            />
          ) : (
            <>
              <div className="grid fit-cols-2 md:fit-cols-3 lg:fit-cols-4 gap-2 sm:gap-4">
                {paginatedItems.map(product => (
                  <Card
                    key={product.id}
                    id={product.id}
                    title={product.name}
                    image={product.full_path.image}
                    href={`/categories/${categorySlug}/${subcategorySlug}/${product.slug}`}
                    price={product}
                  />
                ))}
              </div>
              <Pagination
                currentPage={currentPage}
                totalPages={totalPages}
                onPageChange={goToPage}
                locale={locale}
              />
            </>
          )}
        </div>
      ) : (
        <CatalogEmpty name={currentSubcategory} href={`/categories/${categorySlug}`} />
      )}
    </div>
  );
};

export default SubCategoryPage;

/**
 * Where a subcategory page sends the visitor instead of showing itself, or null.
 *
 * A subcategory flagged `show_products_in_category` is not a storefront level: its products
 * are listed on the category page. One with a single product goes straight to it; `?single=1`
 * tells the product page to leave this level out of its breadcrumb.
 */
function redirectFor(data: SubcategoryData, category: string, subcategory: string): string | null {
  if (data.show_products_in_category) return catalogKey(category);
  const products = data.products ?? [];
  return products.length === 1 ? `${catalogKey(category, subcategory, products[0].slug)}?single=1` : null;
}

export const getServerSideProps: GetServerSideProps = async context => {
  const category = String(context.params?.category ?? '');
  const subcategory = String(context.params?.subcategory ?? '');
  const result = await loadCatalog<SubcategoryData>(context, catalogKey(category, subcategory));
  if (result.status === 'not-found') return { notFound: true };

  const target = result.props.ssr ? redirectFor(result.props.ssr.data, category, subcategory) : null;
  if (target) {
    // A getServerSideProps redirect is NOT locale-prefixed by Next.js.
    const prefix = context.locale && context.locale !== context.defaultLocale ? `/${context.locale}` : '';
    return { redirect: { destination: prefix + target, permanent: false } };
  }
  return { props: result.props };
};
