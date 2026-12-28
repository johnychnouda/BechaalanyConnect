import Category from "@/components/categories/category";
import AccountRow from "@/components/home-page/account-row";
import HomePageHeader from "@/components/home-page/home-page-header";
import WhatsAppStrip from "@/components/home-page/whatsapp-strip";
import Product from "@/components/products/product";
import PageGrid from "@/components/ui/page-grid";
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
import { SITE_NAME } from "@/constants/page-seo";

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
  const bannerSwiper = homepageData?.bannerSwiper || [];
  const homepageSettings = homepageData?.homepageSettings;
  const categories = homepageData?.categories || [];
  const featuredProducts = homepageSettings?.featured_products || [];
  const latestProducts = homepageData?.latest_products || [];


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
    <PageLayout className={`flex flex-col min-h-screen gap-8 pb-32`}>
      <SeoHead seo={homepageData?.seo} />
      {/* The homepage had no <h1> at all — the hero banner's rotating title
          (below) is CMS content inside a Swiper carousel, which keeps every
          slide in the DOM, so making the visible slide title an <h1> would
          put several <h1>s on the page at once as slides cycle. A single
          screen-reader-only one, stable regardless of which slide is
          showing, is the safer fix — no visual change. */}
      <h1 className="sr-only">
        {SITE_NAME[locale === 'ar' ? 'ar' : 'en']}
      </h1>
      <HomePageHeader bannerSwiper={bannerSwiper} />
      <AccountRow />
      <section className="flex flex-col gap-20 px-6 md:px-12">
        {/* Categories */}
        {categories.length > 0 && (
          <PageGrid
            items={categories}
            label={homepageSettings?.categories_section_title}
            renderItem={(item) => <Category key={item.id} category={item} />}
            viewMoreHref="/categories"
          />
        )}
        {/* Featured Products */}
        {featuredProducts.length > 0 && (
          <PageGrid
            items={featuredProducts}
            label={homepageSettings?.featured_products_section_title}
            renderItem={(item) => <Product key={item.id} product={item} />}
          />
        )}
        {/* Latest Products */}
        {latestProducts.length > 0 && (
          <PageGrid
            items={latestProducts}
            label={homepageSettings?.latest_products_section_title}
            renderItem={(item) => <Product key={item.id} product={item} />}
          />
        )}
      </section>
      <WhatsAppStrip text={homepageSettings?.whatsapp_text} />
    </PageLayout>
  );
}

export const getServerSideProps: GetServerSideProps = async (context) => ({
  props: (await loadCatalog<HomepageDataType>(context, '/home')).props,
});
