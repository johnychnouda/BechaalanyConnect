import { useEffect } from "react";
import clsx from "clsx";
import { EyeIcon, EyeSlashIcon, PlusIcon } from "@heroicons/react/24/outline";
import ButtonLink from "./button-link";
import { useAuth } from "@/context/AuthContext";
import { useLanguage } from "@/hooks/use-language";
import { useCreditsBalance, useIsCreditsUpdating } from "@/store/credits.store";
import { useBalanceVisibility } from "@/store/balance-visibility.store";
import { formatPrice } from "@/utils/money";

/**
 * The customer's balance with an eye to show or hide it. Hidden, it is always the same four dots, so
 * not even its length can be read. `large` is the phone menu; otherwise it is the pill in the header,
 * where the link to add credits appears from `sm`.
 */
export default function Balance({ large = false }: { large?: boolean }) {
  const { isApproved, balanceStatus, hasBalance } = useAuth();
  const { isRTL } = useLanguage();
  const balance = useCreditsBalance();
  const isUpdating = useIsCreditsUpdating();
  const { isVisible, restore, toggle } = useBalanceVisibility();
  const t = (en: string, ar: string) => (isRTL ? ar : en);

  useEffect(restore, [restore]);

  const amount = hasBalance ? formatPrice(balance) : balanceStatus === "error" ? t("Not available", "غير متاح") : "…";
  const Eye = isVisible ? EyeSlashIcon : EyeIcon;
  const action = isVisible ? t("Hide balance", "إخفاء الرصيد") : t("Show balance", "إظهار الرصيد");

  return (
    <div
      className={clsx(
        "flex min-w-0 items-center",
        !large && "rounded-full bg-gray-100 dark:bg-white/10"
      )}
    >
      <button
        type="button"
        onClick={toggle}
        title={action}
        aria-label={isVisible ? `${t("Your balance", "رصيدك")}: ${amount}. ${action}` : action}
        className={clsx(
          "press flex min-h-[44px] min-w-0 items-center rounded-full font-semibold tabular-nums text-app-black dark:text-white",
          large ? "gap-3 text-[1.75rem] leading-tight" : "gap-1.5 px-3 text-[13px] sm:text-[15px]",
          isUpdating && "opacity-50"
        )}
      >
        <bdi dir={hasBalance || !isVisible ? "ltr" : undefined} className="truncate">
          {isVisible ? amount : "$ ••••"}
        </bdi>
        <Eye className={clsx("shrink-0 text-gray-600 dark:text-gray-300", large ? "h-6 w-6" : "h-4 w-4 sm:h-5 sm:w-5")} aria-hidden="true" />
      </button>
      {!large && isApproved && (
        <ButtonLink
          href="/account-dashboard/add-credits"
          aria-label={t("Add credits", "إضافة رصيد")}
          title={t("Add credits", "إضافة رصيد")}
          className="press hidden h-[44px] w-[44px] shrink-0 items-center justify-center sm:flex"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-app-red text-white hover:bg-app-red-hover">
            <PlusIcon className="h-4 w-4" strokeWidth={2.5} aria-hidden="true" />
          </span>
        </ButtonLink>
      )}
    </div>
  );
}
