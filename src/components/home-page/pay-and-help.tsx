import React from "react";
import { useRouter } from "next/router";
import ImageWithFallback from "@/components/ui/image-with-fallback";
import WhatsAppChannelButton from "@/components/ui/whatsapp-channel-button";
import { Button } from "@/components/ui/primitives";
import { useAuth } from "@/context/AuthContext";
import { useGlobalContext } from "@/context/GlobalContext";
import type { PaymentMethodType } from "@/types/HomeData.type";

/** The two questions a new customer has: how do I pay, and who do I ask. */
export default function PayAndHelp({ methods = [], helpText }: { methods?: PaymentMethodType[]; helpText?: string }) {
  const { generalData } = useGlobalContext();
  const { user, isApproved } = useAuth();
  const { locale } = useRouter();
  const t = (en: string, ar: string) => (locale === "ar" ? ar : en);
  // The site-wide number, as in the top bar. The homepage's own field is an integer column,
  // too small for a number with its country code, so its link could never open a chat.
  const whatsappNumber = generalData?.settings?.whatsapp_number?.replace(/\D/g, "");
  if (methods.length === 0 && !whatsappNumber) return null;

  return (
    <section className="grid gap-8 rounded-2xl border border-gray-300 p-[20px] dark:border-gray-600 sm:p-8 lg:grid-cols-[1.5fr_1fr] lg:gap-12">
      {methods.length > 0 && (
        <div className="min-w-0">
          <h2 className="text-lg font-bold text-app-black dark:text-white sm:text-[22px]">{t("How you pay", "طريقة الدفع")}</h2>
          <p className="mt-2 max-w-[60ch] text-gray-700 dark:text-gray-300">
            {t(
              "You buy from a credits balance. Add credits with one of these, attach the receipt, and the amount is added once our team has checked it.",
              "تشتري من رصيد حسابك. أضف رصيداً بإحدى هذه الطرق وأرفق الإيصال، ويُضاف المبلغ بعد أن يتحقق منه فريقنا."
            )}
          </p>
          <ul className="mt-4 flex flex-wrap gap-x-6 gap-y-3">
            {methods.map((method) => (
              <li key={method.title} className="flex items-center gap-2 font-semibold text-app-black dark:text-white">
                {method.image && (
                  <span className="relative h-10 w-10 overflow-hidden rounded-lg bg-white">
                    <ImageWithFallback src={method.image} alt="" fill sizes="40px" className="object-contain" placeholderClassName="p-1" />
                  </span>
                )}
                <bdi>{method.title}</bdi>
              </li>
            ))}
          </ul>
          {!user && (
            <Button href="/auth/signup" className="mt-5 !whitespace-normal">{t("Create an account", "إنشاء حساب")}</Button>
          )}
          {user && isApproved && (
            <Button href="/account-dashboard/add-credits" className="mt-5 !whitespace-normal">{t("Add credits", "إضافة رصيد")}</Button>
          )}
        </div>
      )}
      {whatsappNumber && (
        <div className="flex min-w-0 flex-col items-start gap-4">
          <h2 className="text-lg font-bold text-app-black dark:text-white sm:text-[22px]">{t("Need help?", "تحتاج مساعدة؟")}</h2>
          <p className="text-gray-700 dark:text-gray-300">{helpText}</p>
          <WhatsAppChannelButton href={`https://wa.me/${whatsappNumber}`} className="min-h-[44px]" />
        </div>
      )}
    </section>
  );
}
