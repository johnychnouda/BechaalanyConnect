import ContactLines from "@/components/ui/contact-lines";
import ImageWithFallback from "@/components/ui/image-with-fallback";
import PageTitle from "@/components/ui/page-title";
import SocialLinks from "@/components/ui/social-links";
import { WhatsappWhiteIcon } from "@/assets/icons/whatsapp-white.icon";
import SafeHtml from '@/components/ui/safe-html';
import { toMessage } from '@/utils/error-message';
import React, { useEffect, useState } from "react";
import SeoHead from "@/components/ui/SeoHead";
import BackButton from "@/components/ui/back-button";
import { ContactUsDataType } from "@/types/ContactPageData.type";
import { fetchContactUsData } from "@/services/api.service";
import { useRouter } from "next/router";
import { useGlobalContext } from "@/context/GlobalContext";
import { ErrorState } from "@/components/ui/primitives/ErrorState";
import PageLoader from "@/components/ui/PageLoader";
import ContactForm from "@/components/contact-form/ContactForm";

export default function ContactUs() {
  const { generalData } = useGlobalContext();
  const [contactUsData, setContactUsData] = useState<ContactUsDataType | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const [attempt, setAttempt] = useState(0);
  const router = useRouter();

  useEffect(() => {
    if (!router.locale) return;
    setIsLoading(true);
    setError(null);

    fetchContactUsData(router.locale)
      .then((data) => {
        setContactUsData(data);
      })
      .catch((error) => {
        console.error('Error fetching data:', error);
        setContactUsData(null);
        setError(error);
      })
      .finally(() => {
        setIsLoading(false);
      });
  }, [router.locale, attempt]);

  const setting = contactUsData?.contact_page_setting;
  const isArabic = router.locale === 'ar';
  const whatsapp = String(generalData?.settings?.whatsapp_number ?? '').replace(/\D/g, '');

  return (
    <>
      <SeoHead seo={contactUsData?.seo} />

      {isLoading ? <PageLoader /> : error ? (
          <div className="min-h-screen flex items-center justify-center">
            <ErrorState message={toMessage(error, router.locale)} onRetry={() => setAttempt((n) => n + 1)} />
          </div>
        )
        :
        <div className="container mx-auto px-4 py-6 md:px-6 md:py-12 lg:px-8">
          <div className="mb-6">
            <BackButton label={generalData?.settings.back_button_label} />
          </div>
          <PageTitle className="mb-6">{setting?.title}</PageTitle>
          <div className="grid gap-8 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] md:gap-12">
            {/* First, because a WhatsApp message is the fastest way to an answer. */}
            <div className="flex min-w-0 flex-col gap-6">
              <section>
                <h2 className="mb-3 text-xl font-bold text-app-black dark:text-white">{setting?.contact_title || (isArabic ? 'معلومات التواصل' : 'Contact details')}</h2>
                {whatsapp && (
                  <a
                    href={`https://wa.me/${whatsapp}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="press mb-2 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-btn bg-app-whatsapp-green px-5 font-semibold text-white hover:brightness-90"
                  >
                    <span className="flex h-5 w-5 items-center" aria-hidden="true"><WhatsappWhiteIcon /></span>
                    {isArabic ? 'راسلنا على واتساب' : 'Message us on WhatsApp'}
                  </a>
                )}
                <ContactLines phone={contactUsData?.contact_details.phone_number} email={contactUsData?.contact_details.email} />
              </section>

              <section>
                <h2 className="mb-1 text-xl font-bold text-app-black dark:text-white">{setting?.follow_us_title || (isArabic ? 'تابعنا' : 'Follow us')}</h2>
                <SocialLinks />
              </section>

              {/* Decoration, so phones skip it: a hidden lazy picture is not downloaded. */}
              {setting?.full_path.image && (
                <div className="relative hidden aspect-[5/4] w-full overflow-hidden rounded-xl md:block">
                  <ImageWithFallback src={setting.full_path.image} alt="" fill sizes="40vw" className="object-cover" />
                </div>
              )}
            </div>

            <section className="min-w-0 self-start rounded-xl border border-gray-200 p-5 dark:border-gray-700 sm:p-8">
              <SafeHtml className="mb-6 text-gray-700 dark:text-white" html={setting?.description} />
              <ContactForm contactUsData={contactUsData} />
            </section>
          </div>
        </div>
      }
    </>
  );
}
