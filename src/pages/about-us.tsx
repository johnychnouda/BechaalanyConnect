import ContactLines from "@/components/ui/contact-lines";
import ImageWithFallback from "@/components/ui/image-with-fallback";
import PageTitle from "@/components/ui/page-title";
import SocialLinks from "@/components/ui/social-links";
import SafeHtml from '@/components/ui/safe-html';
import { toMessage } from "@/utils/error-message";
import React, { useEffect, useState } from "react";
import SeoHead from "@/components/ui/SeoHead";
import BackButton from "@/components/ui/back-button";
import { useGlobalContext } from "@/context/GlobalContext";
import { fetchAboutUsData } from "@/services/api.service";
import { useRouter } from "next/router";
import { AboutUsDataType } from "@/types/aboutData.type";
import { ErrorState } from "@/components/ui/primitives/ErrorState";
import PageLoader from "@/components/ui/PageLoader";

export default function AboutUs() {
  const { generalData } = useGlobalContext();
  const router = useRouter();
  const [aboutUsData, setAboutUsData] = useState<AboutUsDataType | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!router.locale) return;
    setIsLoading(true);
    setError(null);

    fetchAboutUsData(router.locale)
      .then((data) => {
        setAboutUsData(data);
      })
      .catch((error) => {
        console.error('Error fetching data:', error);
        setAboutUsData(null);
        setError(error);
      })
      .finally(() => {
        setIsLoading(false);
      });
  }, [router.locale, attempt]); 

  const setting = aboutUsData?.about_page_setting;

  return (
    <>
      <SeoHead seo={aboutUsData?.seo} />
      {
        isLoading ? <PageLoader /> : error ? (
          <div className="min-h-screen flex items-center justify-center">
            <ErrorState message={toMessage(error, router.locale)} onRetry={() => setAttempt((n) => n + 1)} />
          </div>
        )
          :
          <div className="container mx-auto px-4 py-6 md:px-6 md:py-12 lg:px-8">
            <div className="mb-6">
              <BackButton label={generalData?.settings.back_button_label} />
            </div>
            <div className="grid gap-10 md:grid-cols-[minmax(0,1fr)_minmax(0,320px)] md:gap-12">
              <div className="flex min-w-0 max-w-3xl flex-col gap-10">
                <section>
                  <PageTitle className="mb-4">{setting?.title}</PageTitle>
                  <SafeHtml className="leading-7 text-gray-700 dark:text-white [&_p]:mb-4" html={setting?.description} />
                </section>

                <section>
                  <h2 className="mb-4 text-xl font-bold text-app-black dark:text-white">{setting?.contact_section_title}</h2>
                  <div className="grid gap-6 sm:grid-cols-2">
                    {aboutUsData?.contact_details.map((contact, index) => (
                      <div key={index} className="min-w-0">
                        {contact.branch_name && <h3 className="font-semibold text-app-black dark:text-white">{contact.branch_name}</h3>}
                        <ContactLines phone={contact.phone_number} email={contact.email} address={contact.address} mapUrl={contact.location_url} />
                      </div>
                    ))}
                  </div>
                </section>

                <section>
                  <h2 className="mb-2 text-xl font-bold text-app-black dark:text-white">{setting?.social_section_title}</h2>
                  <SocialLinks />
                </section>
              </div>

              {/* After the text, and small on phones: the logo is already in the header. */}
              {setting?.full_path.image && (
                <div className="order-last flex items-center justify-center self-start rounded-xl bg-gray-200 p-6">
                  <div className="relative aspect-square w-40 md:w-full">
                    <ImageWithFallback src={setting.full_path.image} alt="Bechaalany Connect" fill sizes="(max-width: 767px) 160px, 272px" className="object-contain" />
                  </div>
                </div>
              )}
            </div>
          </div>
      }
    </>
  );
}
