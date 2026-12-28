import type { ComponentType, SVGProps } from "react";
import { BanknotesIcon, Cog6ToothIcon, HomeIcon, KeyIcon, ShoppingBagIcon } from "@heroicons/react/24/outline";
import { useAuth } from "@/context/AuthContext";
import { useLanguage } from "@/hooks/use-language";

interface AccountLink {
  href: string;
  label: string;
  Icon: ComponentType<SVGProps<SVGSVGElement>>;
}

/** The account pages listed in the header's account menu and in the phone menu. */
export function useAccountLinks(): AccountLink[] {
  const { user } = useAuth();
  const { isRTL } = useLanguage();
  const t = (en: string, ar: string) => (isRTL ? ar : en);
  return [
    { href: "/account-dashboard", label: t("My account", "حسابي"), Icon: HomeIcon },
    { href: "/account-dashboard/my-orders", label: t("My orders", "طلباتي"), Icon: ShoppingBagIcon },
    { href: "/account-dashboard/my-payments", label: t("My payments", "مدفوعاتي"), Icon: BanknotesIcon },
    { href: "/account-dashboard/account-settings", label: t("Account settings", "إعدادات الحساب"), Icon: Cog6ToothIcon },
    ...(user?.api_enabled ? [{ href: "/account-dashboard/api-keys", label: t("API keys", "مفاتيح API"), Icon: KeyIcon }] : []),
  ];
}
