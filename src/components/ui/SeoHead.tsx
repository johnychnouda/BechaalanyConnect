import Head from 'next/head';
import { useRouter } from 'next/router';
import { pageSeo } from '@/constants/page-seo';

type OpenGraph = {
  title?: string | null;
  description?: string | null;
  image?: string | null;
  type?: string | null;
};

type SeoData = {
  title?: string | null;
  description?: string | null;
  keywords?: string | null;
  canonical_url?: string | null;
  og?: OpenGraph | null;
  meta_robots?: string | null; // e.g., "index,follow"
  image?: string | null;
  full_path?: { image?: string | null } | null;
};

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || '').replace(/\/+$/, '');

/** The page's address in one language: English has no prefix, Arabic starts with /ar. */
const addressIn = (locale: string, path: string) =>
  `${SITE_URL}${locale === 'en' ? '' : `/${locale}`}${path === '/' ? (locale === 'en' ? '/' : '') : path}`;

/**
 * Title, description and the search-engine links of a page. Rendered once for every page by
 * _app with the defaults of constants/page-seo.ts; a page renders its own to override them.
 * Every tag has a `key`, which is how next/head replaces the earlier one instead of
 * printing both.
 *
 * Addresses come from the route, never from the caller: the canonical is always the page in
 * its OWN language and without ?page= or ?q=, or Google drops the Arabic pages as copies.
 */
export default function SeoHead({ seo, notFound = false }: { seo?: SeoData | null; notFound?: boolean }) {
  const { asPath, pathname, locale = 'en' } = useRouter();
  const page = pageSeo(notFound ? '/404' : pathname, locale);

  const title = seo?.title || page.title;
  const description = seo?.description || '';
  const keywords = seo?.keywords || '';
  const robots = page.noindex ? 'noindex, follow' : seo?.meta_robots || 'index, follow';
  const image = seo?.og?.image || seo?.full_path?.image || seo?.image || undefined;

  // Without the site's address there is nothing correct to print, and a page kept out of
  // search has no use for a canonical.
  const path = asPath.split(/[?#]/)[0] || '/';
  const linked = SITE_URL !== '' && !page.noindex;
  // One canonical is typed in the CMS for both languages, so it can only be the English one.
  const canonical = (locale === 'en' && seo?.canonical_url) || addressIn(locale, path);

  return (
    <Head>
      <title key="title">{title}</title>
      <meta key="meta-title" name="title" content={title} />
      {description && <meta key="description" name="description" content={description} />}
      {keywords && <meta key="keywords" name="keywords" content={keywords} />}
      <meta key="robots" name="robots" content={robots} />
      {linked && <link key="canonical" rel="canonical" href={canonical} />}
      {linked && <link key="hreflang-en" rel="alternate" hrefLang="en" href={addressIn('en', path)} />}
      {linked && <link key="hreflang-ar" rel="alternate" hrefLang="ar" href={addressIn('ar', path)} />}
      {linked && <link key="hreflang-x" rel="alternate" hrefLang="x-default" href={addressIn('en', path)} />}

      <meta key="og:type" property="og:type" content={seo?.og?.type || 'website'} />
      {linked && <meta key="og:url" property="og:url" content={canonical} />}
      <meta key="og:title" property="og:title" content={seo?.og?.title || title} />
      {(seo?.og?.description || description) && (
        <meta key="og:description" property="og:description" content={seo?.og?.description || description} />
      )}
      {image && <meta key="og:image" property="og:image" content={image} />}

      <meta key="twitter:card" name="twitter:card" content={image ? 'summary_large_image' : 'summary'} />
      <meta key="twitter:title" name="twitter:title" content={title} />
      {description && <meta key="twitter:description" name="twitter:description" content={description} />}
      {image && <meta key="twitter:image" name="twitter:image" content={image} />}
    </Head>
  );
}
