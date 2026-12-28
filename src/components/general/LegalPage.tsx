import React from 'react';
import Link from 'next/link';
import BackButton from '@/components/ui/back-button';
import PageTitle from '@/components/ui/page-title';
import { useGlobalContext } from '@/context/GlobalContext';
import { useLanguage } from '@/hooks/use-language';
import { formatDateOnly } from '@/utils/date';
import { LegalDocument } from '@/constants/legal-content';

/** The shared layout of the Terms and Privacy pages: one column at a readable line length. */
export default function LegalPage({ document }: { document: LegalDocument }) {
  const { generalData } = useGlobalContext();
  const { locale } = useLanguage();
  const isArabic = locale === 'ar';
  const text = isArabic ? document.ar : document.en;

  return (
    <div className="container mx-auto py-12 px-4 md:px-6 lg:px-8">
      <div className="mb-6">
        <BackButton label={generalData?.settings.back_button_label} />
      </div>
      <article className="max-w-3xl text-base leading-7 text-gray-700 dark:text-white">
        <PageTitle className="mb-2">{text.title}</PageTitle>
        <p className="text-sm text-gray-600 dark:text-[#a0a0a0] mb-6">
          {isArabic ? 'آخر تحديث:' : 'Last updated:'}{' '}
          <time dateTime={document.updated}>{formatDateOnly(document.updated, isArabic ? 'ar' : 'en')}</time>
        </p>
        <p className="mb-10">{text.intro}</p>

        {text.sections.map((section) => (
          <section key={section.heading} className="mb-8">
            <h2 className="text-xl font-semibold text-[#070707] dark:text-white mb-2">{section.heading}</h2>
            {section.body.map((paragraph) => (
              <p key={paragraph} className="mb-3">{paragraph}</p>
            ))}
          </section>
        ))}

        <p className="border-t border-gray-200 dark:border-gray-700 pt-6">
          {isArabic ? 'لديك سؤال عن هذه الصفحة؟' : 'Questions about this page?'}{' '}
          <Link href="/contact-us" className="font-semibold text-app-red underline underline-offset-4">
            {isArabic ? 'تواصل معنا' : 'Contact us'}
          </Link>
        </p>
      </article>
    </div>
  );
}
