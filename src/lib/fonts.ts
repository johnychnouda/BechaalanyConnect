import localFont from 'next/font/local';

/**
 * The fonts are files in this project (src/fonts, with their licences). They used to be downloaded
 * from Google during every build, and a deployment failed when Google answered with an address that
 * next/font/google cannot read. Nothing is fetched from Google now, at build time or by visitors.
 *
 * Each file is Google's own subset and holds every weight. The CSS variables are put on <main> in
 * _app.tsx and used by `fontFamily` in tailwind.config.js; globals.css switches to the Arabic ones
 * on the `dir` attribute _document.tsx sets on <html>.
 */
export const inter = localFont({
  src: '../fonts/inter-latin.woff2',
  weight: '400 700',
  variable: '--font-inter',
  display: 'swap',
});

export const notoSansArabic = localFont({
  src: '../fonts/noto-sans-arabic.woff2',
  weight: '400 700',
  variable: '--font-arabic',
  display: 'swap',
  // The fallback would come before the Latin letters below and replace them.
  adjustFontFallback: false,
});

/** English names and prices on Arabic pages: Google keeps these letters in a second file. */
export const notoSansArabicLatin = localFont({
  src: '../fonts/noto-sans-arabic-latin.woff2',
  weight: '400 700',
  variable: '--font-arabic-latin',
  display: 'swap',
  preload: false,
});
