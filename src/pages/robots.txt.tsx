import type { GetServerSideProps } from 'next';

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || '').replace(/\/+$/, '');

/**
 * Pages that must stay out of search but may be linked to (sign-in, search results) carry
 * `noindex` instead: a crawler that is refused here would never read it.
 */
export const getServerSideProps: GetServerSideProps = async ({ res }) => {
  const lines = ['User-agent: *'];
  for (const prefix of ['', '/ar']) {
    lines.push(`Disallow: ${prefix}/account-dashboard`, `Disallow: ${prefix}/account-verification`);
  }
  lines.push('Disallow: /api/');
  if (SITE_URL) lines.push('', `Sitemap: ${SITE_URL}/sitemap.xml`);

  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=3600');
  res.end(`${lines.join('\n')}\n`);
  return { props: {} };
};

export default function Robots() {
  return null;
}
