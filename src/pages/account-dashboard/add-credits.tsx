import PageTitle from "@/components/ui/page-title";
import DashboardLayout from "@/components/ui/dashboard-layout";
import React, { useEffect, useState } from "react";
import { useRouter } from "next/router";
import { fetchCreditTypes } from "@/services/api.service";
import { CreditsType } from "@/types/CreeditsDataTyype";
import ImageWithFallback from "@/components/ui/image-with-fallback";
import Link from "next/link";
import { useGlobalContext } from "@/context/GlobalContext";
import { toMessage } from "@/utils/error-message";
import { ErrorState } from "@/components/ui/primitives/ErrorState";
import { EmptyState } from "@/components/ui/primitives/EmptyState";
import { SkeletonRow } from "@/components/ui/primitives/Skeleton";



export default function AddCredits() {
  const router = useRouter();
  const { dashboardSettings } = useGlobalContext();
  const getCreditTypes = async () => {
    const response = await fetchCreditTypes(router.locale as string);
    return response.credits_types;
  };

  const [creditTypes, setCreditTypes] = useState<CreditsType[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!router.locale) return;
    setIsLoading(true);
    setLoadError(null);
    getCreditTypes()
      .then(setCreditTypes)
      .catch((err) => {
        console.error('Error fetching credit types:', err);
        setLoadError(toMessage(err, router.locale));
      })
      .finally(() => setIsLoading(false));
  }, [router.locale]);



  return (
    <DashboardLayout>
      <div className="flex flex-col gap-3">
        <PageTitle>{dashboardSettings?.dashboard_page_settings?.add_credits_page_title || (router.locale === "ar" ? "إضافة رصيد" : "Add credits")}</PageTitle>
        <p className="text-gray-700 dark:text-gray-200">
          {router.locale === "ar" ? "اختر طريقة الدفع." : "Choose how you want to pay."}
        </p>
        {isLoading && (
          <div className="grid fit-cols-2 gap-4 md:fit-cols-3">
            {[...Array(3)].map((_, i) => (
              <SkeletonRow key={i} withIcon={false} className="h-[clamp(120px,15vw,220px)]" />
            ))}
          </div>
        )}
        {loadError && !isLoading && (
          <ErrorState
            message={loadError}
            onRetry={() => router.reload()}
            retryLabel={router.locale === 'en' ? 'Try again' : 'إعادة المحاولة'}
            className="py-16"
          />
        )}
        {!isLoading && !loadError && creditTypes.length === 0 && (
          <EmptyState
            title={router.locale === 'ar' ? 'لا توجد طرق دفع متاحة الآن.' : 'No payment methods are available right now.'}
            action={{ label: router.locale === 'ar' ? 'تواصل مع الدعم' : 'Contact support', href: '/contact-us' }}
          />
        )}
        {!isLoading && !loadError && creditTypes.length > 0 && (
          <ul className="grid fit-cols-2 gap-4 md:fit-cols-3">
            {creditTypes.map(option => (
              <li key={option.slug}>
                <Link
                  href={`/account-dashboard/add-credits/${option.slug}`}
                  className="press group flex h-full flex-col overflow-hidden rounded-xl border border-gray-300 hover:border-app-red dark:border-gray-600"
                >
                  {/* The logos are drawn for a white background. */}
                  <span className="relative block aspect-[16/10] w-full bg-white">
                    <ImageWithFallback
                      src={option.full_path?.image}
                      alt=""
                      fill
                      sizes="(max-width: 767px) 50vw, 300px"
                      loading="eager"
                      className="object-contain p-3"
                    />
                  </span>
                  <span className="flex min-h-[48px] flex-1 items-center justify-center border-t border-gray-200 px-2 py-2 text-center font-semibold text-app-black dark:border-gray-600 dark:text-white">
                    <bdi>{option.title}</bdi>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </DashboardLayout>
  );
}