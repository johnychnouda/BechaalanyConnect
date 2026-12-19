import React, { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/router';
import { type GetServerSideProps } from 'next';
import { getToken } from 'next-auth/jwt';
import BackButton from '@/components/ui/back-button';
import ComingSoon from '@/components/ui/coming-soon';
import Breadcrumb from '@/components/ui/breadcrumb';
import Card from '@/components/ui/card';
import { fetchProductsData } from '@/services/api.service';
import { useGlobalContext } from '@/context/GlobalContext';
import CardSkeleton from '@/components/ui/card-skeleton';
import SeoHead from '@/components/ui/SeoHead';
import { useLanguage } from '@/hooks/use-language';
import { useCatalogAudienceKey } from '@/hooks/use-catalog-audience-key';
import { ErrorState } from '@/components/ui/primitives/ErrorState';
import { EmptyState } from '@/components/ui/primitives/EmptyState';
import { Input } from '@/components/ui/primitives/Input';
import Pagination from '@/components/ui/pagination';
import { MagnifyingGlassIcon } from '@heroicons/react/24/outline';
import { useListSearchPagination } from '@/hooks/use-list-search-pagination';

interface Product {
  id: string;
  name: string;
  slug: string;
  full_path: {
    image: string | null;
  };
  price: number;
  description: string;
}

const SubCategoryPage: React.FC = () => {
  const router = useRouter();
  const { category: categorySlug, subcategory: subcategorySlug } = router.query;
  const [products, setProducts] = useState<Product[]>([]);
  const [currentCategory, setCurrentCategory] = useState<string>('');
  const [currentSubcategory, setCurrentSubcategory] = useState<string>('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { generalData } = useGlobalContext();
  const { locale } = useLanguage();
  const audienceKey = useCatalogAudienceKey();

  useEffect(() => {
    if (!router.locale || !categorySlug || audienceKey === 'loading') return;
    setIsLoading(true);
    setError(null);

    fetchProductsData(router.locale, categorySlug as string, subcategorySlug as string)
      .then(data => {
        if (data && typeof data === 'object') {
          // Hidden level (see getServerSideProps): mirror its redirect for a
          // client-side navigation that skipped it.
          if (data.show_products_in_category) {
            router.replace(`/categories/${categorySlug}`);
            return;
          }
          setProducts(data.products || []);
          setCurrentCategory(data.category || '');
          setCurrentSubcategory(data.subcategory || '');
        } else {
          console.error('Products data is invalid:', data);
          setProducts([]);
          setCurrentCategory('');
          setCurrentSubcategory('');
          setError(
            locale === 'ar' ? 'تم استلام بيانات بتنسيق غير صالح' : 'Invalid data format received'
          );
        }
      })
      .catch(error => {
        console.error('Error fetching Products:', error);
        setProducts([]);
        setCurrentCategory('');
        setCurrentSubcategory('');
        setError(locale === 'ar' ? 'تعذر تحميل المنتجات' : 'Failed to load Products');
      })
      .finally(() => {
        setIsLoading(false);
      });
  }, [router.locale, categorySlug, subcategorySlug, locale, audienceKey]);

  const shouldRedirectToSingleProduct = useMemo(() => {
    return !isLoading && products && products.length === 1;
  }, [isLoading, products]);

  useEffect(() => {
    if (shouldRedirectToSingleProduct) {
      const onlyProduct = products[0];
      // `?single=1` mirrors getServerSideProps' redirect below — omitting it
      // here (as this used to) meant a client-side navigation into a
      // single-product subcategory landed on the product page with a
      // different breadcrumb than the same page reached via a fresh SSR load.
      router.replace(`/categories/${categorySlug}/${subcategorySlug}/${onlyProduct.slug}?single=1`);
    }
  }, [shouldRedirectToSingleProduct, products, router, categorySlug, subcategorySlug]);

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

  // Early return check AFTER all hooks
  if (!categorySlug || !subcategorySlug) {
    return null;
  }

  const breadcrumbItems = [
    { label: generalData?.settings?.homepage_label || '', href: '/' },
    { label: generalData?.settings?.categories_label || '', href: '/categories' },
    { label: currentCategory, href: `/categories/${categorySlug}` },
    { label: currentSubcategory },
  ];

  return (
    <div className="container mx-auto px-2 sm:px-4 py-4 sm:py-8">
      <SeoHead
        seo={{
          title: `${currentSubcategory || subcategorySlug} - Bechaalany Connect`,
          description: `Browse subcategory ${currentSubcategory || subcategorySlug}`,
          og: {
            title: `${currentSubcategory || subcategorySlug} - Bechaalany Connect`,
            description: `Browse subcategory ${currentSubcategory || subcategorySlug}`,
            image: generalData?.settings?.full_path?.logo || undefined,
            url: `${process.env.NEXT_PUBLIC_SITE_URL}/categories/${categorySlug}/${subcategorySlug}`,
            type: 'website',
          },
          canonical_url: `${process.env.NEXT_PUBLIC_SITE_URL}/categories/${categorySlug}/${subcategorySlug}`,
          meta_robots: 'index, follow',
          keywords: `${currentSubcategory || subcategorySlug} - ${currentCategory || categorySlug} - Bechaalany Connect`,
        }}
      />
      <div className="px-2 sm:px-0">
        <Breadcrumb items={breadcrumbItems} />
        <BackButton
          href={`/categories/${categorySlug}`}
          className="mb-2 sm:mb-4"
          label={generalData?.settings.back_button_label || ''}
        />
      </div>

      {!isLoading && !error && (
        <h1 className="text-[clamp(20px,5vw,32px)] font-bold text-gray-900 dark:text-white mt-4 sm:mt-8 mb-4 px-2 sm:px-0">
          {currentSubcategory}
        </h1>
      )}
      {isLoading ? (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 py-8">
          {[...Array(4)].map((_, i) => (
            <CardSkeleton key={i} />
          ))}
        </div>
      ) : error ? (
        /* Was set but never rendered — a failed fetch fell through to the
           `products.length > 0` check below and rendered <ComingSoon>,
           exactly like the parent category page's same bug. */
        <ErrorState
          message={error}
          onRetry={() => router.reload()}
          retryLabel={locale === 'ar' ? 'إعادة المحاولة' : 'Try again'}
        />
      ) : shouldRedirectToSingleProduct ? null : products.length > 0 ? (
        <div className="mt-4 sm:mt-8 px-2 sm:px-0">
          <div className="relative mb-6 max-w-md">
            <MagnifyingGlassIcon
              className="w-5 h-5 absolute top-1/2 -translate-y-1/2 start-4 text-neutral-400 pointer-events-none"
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
              <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2 sm:gap-4">
                {paginatedItems.map(product => (
                  <Card
                    key={product.id}
                    id={product.id}
                    title={product.name}
                    image={product.full_path.image}
                    type="product"
                    href={`/categories/${categorySlug}/${subcategorySlug}/${product.slug}`}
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
        <ComingSoon />
      )}
    </div>
  );
};

export default SubCategoryPage;

export const getServerSideProps: GetServerSideProps = async context => {
  try {
    const locale = context.locale || 'en';
    const { category, subcategory } = context.params as { category: string; subcategory: string };

    // The catalog depends on who is signed in (user-type visibility), so the redirect
    // decisions below are made for this customer, and never cached for another.
    context.res.setHeader('Cache-Control', 'private, no-store');
    const jwt = await getToken({ req: context.req });
    const data = await fetchProductsData(locale, category, subcategory, (jwt as { laravelToken?: string } | null)?.laravelToken);
    // A getServerSideProps redirect is NOT locale-prefixed by Next.js.
    const prefix = locale === (context.defaultLocale || 'en') ? '' : `/${locale}`;

    // A subcategory flagged `show_products_in_category` is not a storefront
    // level — its products are listed on the category page itself.
    if (data?.show_products_in_category) {
      return {
        redirect: {
          destination: `${prefix}/categories/${category}`,
          permanent: false,
        },
      };
    }

    const products = data?.products || [];

    if (Array.isArray(products) && products.length === 1) {
      const productSlug = products[0]?.slug;
      if (productSlug) {
        return {
          redirect: {
            destination: `${prefix}/categories/${category}/${subcategory}/${productSlug}?single=1`,
            permanent: false,
          },
        };
      }
    }

    return { props: {} };
  } catch {
    return { props: {} };
  }
};
