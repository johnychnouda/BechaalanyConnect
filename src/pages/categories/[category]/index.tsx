import React, { useMemo } from 'react';
import type { GetServerSideProps } from 'next';
import { useRouter } from 'next/router';
import CatalogEmpty from '@/components/ui/catalog-empty';
import type { FromPriceFields } from '@/components/ui/from-price';
import Breadcrumb from '@/components/ui/breadcrumb';
import Card from '@/components/ui/card';
import NotFound from '@/pages/404';
import { useGlobalContext } from '@/context/GlobalContext';
import { fetchSubCategoriesData } from '@/services/api.service';
import CardSkeleton from '@/components/ui/card-skeleton';
import SeoHead from '@/components/ui/SeoHead';
import { useLanguage } from '@/hooks/use-language';
import { catalogKey, useCatalogData, type CatalogProps } from '@/hooks/use-catalog-data';
import { loadCatalog } from '@/lib/server-catalog';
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

interface SubCategory extends FromPriceFields {
  id: number;
  slug: string;
  title: string;
  products_count?: number;
  full_path: {
    image: string | null;
  };
}

// A product from a subcategory flagged `show_products_in_category` — listed
// here on the category page, since that subcategory is not a storefront level.
interface CategoryProduct extends FromPriceFields {
  id: number;
  slug: string;
  name: string;
  full_path: {
    image: string | null;
  };
  subcategory: {
    slug: string;
  };
}

type CategoryItem =
  | { kind: 'subcategory'; item: SubCategory }
  | { kind: 'product'; item: CategoryProduct };

const SubCategoryCard = ({
  category,
  parentSlug,
}: {
  category: SubCategory;
  parentSlug: string;
}) => {
  const subcategorySlug = category.slug;
  return (
    <Card
      id={category.id.toString()}
      title={category.title}
      image={category.full_path.image}
      href={`/categories/${parentSlug}/${subcategorySlug}`}
      count={category.products_count === 1 ? undefined : category.products_count}
      price={category}
    />
  );
};

interface CategoryData {
  subcategories: SubCategory[];
  products: CategoryProduct[];
  category: string;
}

const SEARCH_FROM = 8;

// Constants, so an empty list is the same list on every render.
const NO_SUBCATEGORIES: SubCategory[] = [];
const NO_PRODUCTS: CategoryProduct[] = [];

export default function CategoryPage({ ssr }: CatalogProps<CategoryData>) {
  const router = useRouter();
  const category = String(router.query.category ?? '');
  const { generalData } = useGlobalContext();
  const { locale } = useLanguage();
  const { data, error, notFound, isLoading, reload } = useCatalogData<CategoryData>(
    ssr,
    category ? `/${locale}${catalogKey(category)}` : '',
    () => fetchSubCategoriesData(locale, category)
  );
  const subCategories = data?.subcategories ?? NO_SUBCATEGORIES;
  const products = data?.products ?? NO_PRODUCTS;
  const currentCategory = calmTitle(data?.category ?? '');

  // Subcategories first, then the products listed directly on this category.
  const items = useMemo<CategoryItem[]>(
    () => [
      ...subCategories.map(item => ({ kind: 'subcategory' as const, item })),
      ...products.map(item => ({ kind: 'product' as const, item })),
    ],
    [subCategories, products]
  );

  // Search mirrored to ?q= and page to ?page=, so refresh/share keep both.
  const { searchQuery, setSearchQuery, filteredItems, paginatedItems, currentPage, totalPages, goToPage } =
    useListSearchPagination(
      items,
      entry => (entry.kind === 'subcategory' ? entry.item.title : entry.item.name),
      { isLoading, resetKey: category }
    );

  // After all hooks.
  if (notFound) return <NotFound />;

  const hasContent = items.length > 0;

  const breadcrumbItems = [
    { label: generalData?.settings?.homepage_label || '', href: '/' },
    { label: generalData?.settings?.categories_label || '', href: '/categories' },
    { label: currentCategory },
  ];

  return (
    <div className="mx-auto w-full max-w-[1440px] px-4 pb-16 pt-6 md:px-12">
      {data && (
        <SeoHead
          seo={{
            title: withSiteName(currentCategory, locale),
            description:
              locale === 'ar' ? `تصفّح ${isolate(currentCategory)} على بشعلاني كونكت` : `Browse ${currentCategory} on Bechaalany Connect`,
            og: { image: generalData?.settings?.full_path?.logo },
          }}
        />
      )}
      <Breadcrumb items={breadcrumbItems} />
      {isLoading ? (
        <div className="grid grid-cols-2 gap-x-4 gap-y-6 sm:gap-x-6 md:grid-cols-3 lg:grid-cols-4 py-8">
          {[...Array(4)].map((_, i) => (
            <CardSkeleton key={i} />
          ))}
        </div>
      ) : error ? (
        /* A genuine fetch failure and "this category has no subcategories yet"
           are different things and must not look the same — `error` used to
           be set here but never rendered, so an outage fell through to the
           `hasContent` check below and rendered <ComingSoon>, telling the
           customer the category was an upcoming release instead of down. */
        <div>
          <BackButton href="/categories" className="mb-4" label={generalData?.settings.back_button_label || ''} />
          <ErrorState
            message={locale === 'ar' ? 'تعذر تحميل الفئة' : 'Failed to load this category'}
            onRetry={reload}
            retryLabel={locale === 'ar' ? 'إعادة المحاولة' : 'Try again'}
          />
        </div>
      ) : hasContent ? (
        <div>
          <h1 className="mb-6 break-words text-[min(1.625rem,10vw)] sm:text-[2rem] font-bold leading-tight text-app-black dark:text-white">
            {currentCategory}
          </h1>
          {/* A handful of items needs no search box. */}
          {(items.length > SEARCH_FROM || searchQuery) && (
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
                    ? `ابحث في ${currentCategory}...`
                    : `Search in ${currentCategory}...`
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
              <div className="grid fit-cols-2 md:fit-cols-3 lg:fit-cols-4 gap-4">
                {paginatedItems.map(entry =>
                  entry.kind === 'subcategory' ? (
                    <SubCategoryCard
                      key={`subcategory-${entry.item.id}`}
                      category={entry.item}
                      parentSlug={category}
                    />
                  ) : (
                    <Card
                      key={`product-${entry.item.id}`}
                      id={entry.item.id.toString()}
                      title={entry.item.name}
                      image={entry.item.full_path.image}
                      href={`/categories/${category}/${entry.item.subcategory.slug}/${entry.item.slug}`}
                      price={entry.item}
                    />
                  )
                )}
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
        <CatalogEmpty name={currentCategory} />
      )}
    </div>
  );
}

export const getServerSideProps: GetServerSideProps = async context => {
  const result = await loadCatalog<CategoryData>(context, catalogKey(context.params?.category));
  return result.status === 'not-found' ? { notFound: true } : { props: result.props };
};
