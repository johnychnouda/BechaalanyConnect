import type { GetServerSideProps } from 'next';

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || '').replace(/\/+$/, '');
const STATIC_PATHS = ['', '/categories', '/about-us', '/contact-us', '/terms', '/privacy'];
const FRESH_FOR_MS = 60 * 60 * 1000;

let cached: { at: number; xml: string } | null = null;

const escapeXml = (value: string) =>
  value.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

const entry = (path: string): string => {
  const en = escapeXml(SITE_URL + (path || '/'));
  const ar = escapeXml(`${SITE_URL}/ar${path}`);
  const links =
    `<xhtml:link rel="alternate" hreflang="en" href="${en}"/>` +
    `<xhtml:link rel="alternate" hreflang="ar" href="${ar}"/>` +
    `<xhtml:link rel="alternate" hreflang="x-default" href="${en}"/>`;
  return `<url><loc>${en}</loc>${links}</url>\n<url><loc>${ar}</loc>${links}</url>`;
};

/**
 * The whole catalog from one API call (guest catalog only, so a restricted product is never
 * named), kept for an hour. A failed read serves the last good copy or a 503, never a
 * sitemap with the products missing: search engines would take that as the products gone.
 */
export const getServerSideProps: GetServerSideProps = async ({ res, locale, defaultLocale }) => {
  // One file for both languages, and nothing correct to print without the site's address.
  if (!SITE_URL || locale !== defaultLocale) return { notFound: true };

  if (!cached || Date.now() - cached.at > FRESH_FOR_MS) {
    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/sitemap`, {
        headers: { Accept: 'application/json' },
        cache: 'no-store',
        signal: AbortSignal.timeout(10000),
      });
      if (!response.ok) throw new Error(`the API answered ${response.status}`);
      const { paths } = (await response.json()) as { paths: string[] };
      const catalog = paths.map((path) => `/categories/${path.split('/').map(encodeURIComponent).join('/')}`);
      cached = {
        at: Date.now(),
        xml:
          '<?xml version="1.0" encoding="UTF-8"?>\n' +
          '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n' +
          `${[...STATIC_PATHS, ...catalog].map(entry).join('\n')}\n</urlset>\n`,
      };
    } catch (error) {
      console.error('Could not build the sitemap:', error instanceof Error ? error.message : error);
    }
  }

  if (!cached) {
    res.statusCode = 503;
    res.setHeader('Retry-After', '600');
    res.end();
    return { props: {} };
  }

  res.setHeader('Content-Type', 'application/xml; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=3600');
  res.end(cached.xml);
  return { props: {} };
};

export default function Sitemap() {
  return null;
}
