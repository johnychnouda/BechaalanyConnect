import AccountRow from "@/components/home-page/account-row";
import CategoryTiles from "@/components/home-page/category-tiles";
import HomeHero from "@/components/home-page/home-hero";
import PayAndHelp from "@/components/home-page/pay-and-help";
import ProductRows from "@/components/home-page/product-rows";
import SectionHeading from "@/components/home-page/section-heading";
import Product from "@/components/products/product";
import PageLayout from "@/components/ui/page-layout";
import { HomepageProvider, useHomepageContext } from "@/context/HomepageContext";
import PageLoader from "@/components/ui/PageLoader";
import SeoHead from "@/components/ui/SeoHead";
import { useRouter } from "next/router";
import type { GetServerSideProps } from "next";
import { ErrorState } from "@/components/ui/primitives/ErrorState";
import { loadCatalog } from "@/lib/server-catalog";
import type { CatalogProps } from "@/hooks/use-catalog-data";
import type { HomepageDataType } from "@/types/HomeData.type";

/** The first products picked in the CMS. The rest go in a row for their own category. */
const POPULAR_COUNT = 8;

export default function Home({ ssr }: CatalogProps<HomepageDataType>) {

  return (
    <HomepageProvider ssr={ssr}>
      <HomeContent />
    </HomepageProvider>
  );
}

function HomeContent() {
  const { homepageData, homepageError, reload } = useHomepageContext();
  const { locale } = useRouter();
  const homepageSettings = homepageData?.homepageSettings;
  const categories = homepageData?.categories || [];
  const featuredProducts = homepageSettings?.featured_products || [];

  if (homepageError) {
    return (
      <PageLayout className="flex flex-col min-h-screen items-center justify-center gap-4 px-4 text-center">
        <ErrorState
          message={locale === 'ar' ? 'تعذر تحميل الصفحة الرئيسية.' : 'We could not load the homepage.'}
          onRetry={reload}
          retryLabel={locale === 'ar' ? 'إعادة المحاولة' : 'Try again'}
        />
      </PageLayout>
    );
  }

  if (!homepageData) {
    return <PageLoader />;
  }

  return (
    <PageLayout className="min-h-screen pb-24">
      <SeoHead seo={homepageData?.seo} />
      <HomeHero banners={homepageData.bannerSwiper ?? []} products={featuredProducts} popularCount={POPULAR_COUNT} />
      <div className="mx-auto flex max-w-[1440px] flex-col gap-12 px-[24px] pt-8 md:px-12 md:pt-10 lg:gap-16">
        <AccountRow />
        {categories.length > 0 && (
          <section className="flex flex-col gap-4">
            <SectionHeading title={homepageSettings?.categories_section_title} href="/categories" />
            <CategoryTiles categories={categories} />
          </section>
        )}
        {featuredProducts.length > 0 && (
          <section className="flex flex-col gap-4">
            <SectionHeading title={homepageSettings?.featured_products_section_title} />
            <div className="grid fit-cols-2 gap-x-4 gap-y-6 lg:fit-cols-4">
              {featuredProducts.slice(0, POPULAR_COUNT).map((product) => (
                <Product key={product.id} product={product} />
              ))}
            </div>
          </section>
        )}
        <ProductRows products={featuredProducts.slice(POPULAR_COUNT)} />
        <PayAndHelp methods={homepageData.payment_methods} helpText={homepageSettings?.whatsapp_text} />
      </div>
    </PageLayout>
  );
}

export const getServerSideProps: GetServerSideProps = async (context) => ({
  props: (await loadCatalog<HomepageDataType>(context, '/home')).props,
});
