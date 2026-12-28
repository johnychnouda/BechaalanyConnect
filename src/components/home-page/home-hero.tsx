import React from "react";
import Link from "next/link";
import clsx from "clsx";
import { useRouter } from "next/router";
import { HeroBackground, HeroControls } from "@/components/home-page/hero-background";
import ImageWithFallback from "@/components/ui/image-with-fallback";
import ProductSearch from "@/components/ui/product-search";
import { SITE_NAME } from "@/constants/page-seo";
import { useHeroSlides } from "@/hooks/use-hero-slides";
import type { BannerSwiperType, ProductType } from "@/types/HomeData.type";
import { productHref } from "@/utils/product-href";

/** What customers look for by name. Each one opens the search results for that word. */
const SHORTCUTS = ["PUBG", "Alfa", "Touch", "Netflix", "ChatGPT"];
const COLLAGE_SIZE = 4;

/** "touch-direct-recharge" -> "touch". The slug, because it is the same in both languages. */
const brandOf = (product: ProductType) => product.slug.toLowerCase().split(/[\s-]/)[0];

/**
 * Four pictures that do not repeat the popular products listed just below: another product of
 * the same brand has the same logo. One per category first, then the others. The popular ones
 * fill in only when the CMS list is short.
 */
function pickPictures(products: ProductType[], popularCount: number): ProductType[] {
  const withPicture = (list: ProductType[]) => list.filter((product) => product.full_path.image);
  const seen = new Set(products.slice(0, popularCount).map(brandOf));
  const others = withPicture(products.slice(popularCount)).filter((product) => {
    const isNew = !seen.has(brandOf(product));
    seen.add(brandOf(product));
    return isNew;
  });
  const categoryOf = (product: ProductType) => product.subcategory?.category?.slug;
  const onePerCategory = others.filter(
    (product, i) => others.findIndex((other) => categoryOf(other) === categoryOf(product)) === i
  );
  return [...new Set([...onePerCategory, ...others, ...withPicture(products)])].slice(0, COLLAGE_SIZE);
}

/**
 * What the store sells and a search box. The texts are always the first banner's, from the CMS.
 * Behind them: the banners' images and videos, or plain red when there are none.
 */
type Props = {
  banners: BannerSwiperType[];
  products: ProductType[];
  /** How many of the first products the page lists as popular. */
  popularCount: number;
};

export default function HomeHero({ banners, products, popularCount }: Props) {
  const router = useRouter();
  const isArabic = router.locale === "ar";
  const collage = pickPictures(products, popularCount);
  const banner = banners[0];
  const hero = useHeroSlides(banners, isArabic);

  return (
    <section
      {...hero.sectionProps}
      className={clsx("relative isolate bg-app-red text-white", hero.slides.length > 1 && "touch-pan-y touch-pinch-zoom")}
    >
      <HeroBackground hero={hero} />
      <div className="mx-auto grid max-w-[1440px] items-center gap-10 px-6 py-8 md:px-12 md:py-12 lg:grid-cols-[1.2fr_1fr]">
        <div className="min-w-0">
          <h1 className="max-w-[18ch] text-balance break-words text-[min(1.875rem,11vw)] font-bold leading-tight sm:text-[2.375rem] xl:text-[min(3rem,5vw)]">
            {banner?.title || SITE_NAME[isArabic ? "ar" : "en"]}
          </h1>
          {banner?.subtitle && <p className="mt-3 text-base sm:text-lg">{banner.subtitle}</p>}
          {banner?.description && <p className="mt-2 text-base">{banner.description}</p>}

          <ProductSearch className="mt-6" />

          <nav aria-label={isArabic ? "عمليات بحث سريعة" : "Quick searches"} className="mt-3">
            <ul className="-ms-2 flex flex-wrap gap-x-1">
              {SHORTCUTS.map((name) => (
                <li key={name}>
                  <Link
                    href={`/search?name=${encodeURIComponent(name)}`}
                    className="inline-flex min-h-[44px] items-center px-2 font-semibold underline decoration-white/50 underline-offset-4 hover:decoration-white focus-visible:outline-white"
                  >
                    <bdi>{name}</bdi>
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <HeroControls hero={hero} isArabic={isArabic} />
        </div>

        {/* Wide screens only. The same products are listed further down, so phones skip them,
            and the links are left out of the tab order for the same reason. */}
        {collage.length === COLLAGE_SIZE && (
          <div aria-hidden="true" className="hidden grid-cols-2 gap-4 lg:grid">
            {collage.map((product, i) => (
              <Link
                key={product.id}
                href={productHref(product)}
                tabIndex={-1}
                className={clsx(
                  "relative block aspect-[16/10] overflow-hidden rounded-xl",
                  i % 2 ? "translate-y-4" : "-translate-y-4",
                  // Keeps them apart from the picture or video behind.
                  hero.active && "shadow-lg ring-1 ring-white/50"
                )}
              >
                <ImageWithFallback src={product.full_path.image} alt="" fill sizes="22vw" className="object-cover" />
              </Link>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
