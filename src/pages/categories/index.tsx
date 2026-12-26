import React from 'react';
import type { GetServerSideProps } from 'next';
import BackButton from '@/components/ui/back-button';
import Breadcrumb from '@/components/ui/breadcrumb';
import Card from '@/components/ui/card';
import { useGlobalContext } from '@/context/GlobalContext';
import { useRouter } from 'next/router';
import { fetchCategoriesData } from '@/services/api.service';
import { Category } from '@/types/category.type';
import CardSkeleton from '@/components/ui/card-skeleton';
import { useCatalogData, type CatalogProps } from '@/hooks/use-catalog-data';
import { loadCatalog } from '@/lib/server-catalog';
import { toMessage } from '@/utils/error-message';
import { ErrorState } from '@/components/ui/primitives/ErrorState';
import { EmptyState } from '@/components/ui/primitives/EmptyState';

const CategoryCard: React.FC<{ category: Category }> = ({ category }) => {
  return (
    <Card
      id={category.id.toString()}
      title={category.title}
      image={category.full_path.image}
      type="category"
      href={`/categories/${category.slug}`} />
  );
};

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
    <div className="container mx-auto px-4 py-6">
      <Breadcrumb items={breadcrumbItems} />
      <BackButton href="/" className="mb-4" label={generalData?.settings.back_button_label} />


      {/* Page Title */}
      <h1 className="text-2xl font-bold mb-6 dark:text-app-red">{label}</h1>

      {/* Categories Grid */}
      {isLoading ? (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 py-8">
          {[...Array(4)].map((_, i) => (
            <CardSkeleton key={i} />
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
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {categories.map((category: Category) => (
            <CategoryCard key={category.id} category={category} />
          ))}
        </div>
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
