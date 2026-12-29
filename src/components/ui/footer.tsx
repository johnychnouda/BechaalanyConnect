import { useGlobalContext } from '@/context/GlobalContext';
import { useLanguage } from '@/hooks/use-language';
import Link from 'next/link';
import React from 'react';

const LINKS = [
  { href: '/about-us', en: 'About Us', ar: 'من نحن' },
  { href: '/contact-us', en: 'Contact Us', ar: 'اتصل بنا' },
  { href: '/terms', en: 'Terms', ar: 'الشروط' },
  { href: '/privacy', en: 'Privacy', ar: 'الخصوصية' },
];

export default function Footer() {
  const { generalData } = useGlobalContext();
  const { locale } = useLanguage();
  const isArabic = locale === 'ar';
  return (
    <footer className="bg-app-red text-app-white">
      <div className="site-width md:max-lg:px-8 flex flex-col items-center gap-x-6 py-2 md:flex-row md:justify-between">
        <nav aria-label={isArabic ? 'روابط أسفل الصفحة' : 'Footer'}>
          <ul className="flex flex-wrap justify-center gap-x-5 md:gap-x-6">
            {LINKS.map(link => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className="flex items-center justify-center min-h-[44px] min-w-[44px] text-sm font-semibold underline-offset-4 hover:underline"
                >
                  {isArabic ? link.ar : link.en}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        {/* A space keeps the bar's height until the text arrives. */}
        <p className="text-xs md:text-sm font-semibold text-center py-1">
          {generalData?.settings.footer_copyright || '\u00a0'}
        </p>
      </div>
    </footer>
  );
}
