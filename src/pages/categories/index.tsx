import React from 'react';
import type { GetServerSideProps } from 'next';
import Breadcrumb from '@/components/ui/breadcrumb';
import { useGlobalContext } from '@/context/GlobalContext';
import { useRouter } from 'next/router';
import { fetchCategoriesData } from '@/services/api.service';
import { Category } from '@/types/category.type';
import CategoryTiles from '@/components/home-page/category-tiles';
import ProductSearch from '@/components/ui/product-search';
import { Skeleton } from '@/components/ui/primitives/Skeleton';
import { useCatalogData, type CatalogProps } from '@/hooks/use-catalog-data';
import { loadCatalog } from '@/lib/server-catalog';
import { toMessage } from '@/utils/error-message';
import { ErrorState } from '@/components/ui/primitives/ErrorState';
import { EmptyState } from '@/components/ui/primitives/EmptyState';

const COLUMNS = 'sm:fit-cols-3 lg:fit-cols-4 xl:fit-cols-5';

const CategoriesPage = ({ ssr }: CatalogProps<Category[]>) => {
  const { generalData } = useGlobalContext();
  const { locale = 'en' } = useRouter();
  const isArabic = locale === 'ar';
  const { data, error, isLoading, reload } = useCatalogData<Category[]>(
    ssr,
    `/${locale}/categories`,
    () => fetchCategoriesData(locale)
  );
  const categories = data ?? [];
  const label = generalData?.settings.categories_label || (isArabic ? 'الفئات' : 'Categories');

  const breadcrumbItems = [
    { label: generalData?.settings.homepage_label || (isArabic ? 'الرئيسية' : 'Home'), href: '/' },
    { label }
  ];

  return (
    <div className="mx-auto w-full max-w-[1440px] px-4 pb-16 pt-6 md:px-12">
      <Breadcrumb items={breadcrumbItems} />
      <h1 className="break-words text-[min(1.625rem,10vw)] sm:text-[2rem] font-bold leading-tight text-app-black dark:text-white">{label}</h1>
      <ProductSearch className="mb-8 mt-4 border border-gray-500 dark:border-transparent" />

      {isLoading ? (
        <div className={`grid fit-cols-2 gap-3 ${COLUMNS}`}>
          {[...Array(10)].map((_, i) => (
            <Skeleton key={i} className="h-[74px] sm:h-[116px]" rounded="rounded-xl" />
          ))}
        </div>
      ) : error ? (
        <ErrorState
          message={toMessage(error, locale)}
          onRetry={reload}
        />
      ) : categories.length === 0 ? (
        <EmptyState
          title={isArabic ? 'لم يتم العثور على أي فئات' : 'No categories found'}
          action={{
            label: isArabic ? 'العودة للرئيسية' : 'Back to home',
            href: '/',
          }}
        />
      ) : (
        <CategoryTiles categories={categories} className={COLUMNS} />
      )}
    </div>
  );
};

export default CategoriesPage;

export const getServerSideProps: GetServerSideProps = async (context) => {
  const result = await loadCatalog<{ categories: Category[] }>(context, '/categories');
  const ssr = result.props.ssr;
  return { props: { ssr: ssr && { ...ssr, data: ssr.data.categories } } };
};
