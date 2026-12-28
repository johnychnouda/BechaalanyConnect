import React from "react";
import { useRouter } from "next/router";
import { useAuth } from "@/context/AuthContext";
import { useCreditsBalance } from "@/store/credits.store";
import BlurredPrice from "@/components/ui/BlurredPrice";
import { Button } from "@/components/ui/primitives";

/** What a returning customer comes for: the balance, a top-up, their orders. */
export default function AccountRow() {
  const { isApproved, balanceStatus } = useAuth();
  const balance = useCreditsBalance();
  const { locale } = useRouter();
  const t = (en: string, ar: string) => (locale === "ar" ? ar : en);

  // Everyone else gets the site-wide verification banner: they cannot add credits yet.
  if (!isApproved) return null;

  return (
    <section
      aria-label={t("Your account", "حسابك")}
      className="mx-6 md:mx-12 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 rounded-2xl border border-app-red/30 px-4 py-3"
    >
      <p className="flex items-center gap-2 text-app-black dark:text-white">
        <span>{t("Your balance", "رصيدك")}</span>
        {balanceStatus === "known" ? (
          <BlurredPrice price={balance} />
        ) : (
          <span className="text-gray-600 dark:text-gray-300">
            {balanceStatus === "error" ? t("Not available", "غير متاح") : "…"}
          </span>
        )}
      </p>
      <div className="flex flex-wrap gap-2">
        <Button href="/account-dashboard/add-credits">{t("Add credits", "إضافة رصيد")}</Button>
        <Button href="/account-dashboard/my-orders" variant="outline">{t("My orders", "طلباتي")}</Button>
      </div>
    </section>
  );
}
