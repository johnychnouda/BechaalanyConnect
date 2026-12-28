import React from "react";
import Link from "next/link";
import Image from "next/image";
import clsx from "clsx";
import { useRouter } from "next/router";
import { ArrowRightOnRectangleIcon, BellIcon, KeyIcon } from "@heroicons/react/24/outline";
import { useAuth } from "@/context/AuthContext";
import { DashboardMenuItem } from "@/types/Dashboard.type";

const HOME = "/account-dashboard";

/** The account menu: tiles above the page on phones, all of them visible, and a column from `xl`. */
export default function AccountSidebar({ menuItems, logoutButton }: { menuItems: DashboardMenuItem[] | null; logoutButton: string | null }) {
  const router = useRouter();
  const isArabic = router.locale === "ar";
  // Not usePathname(): it is null on the first render of a dynamic page (my-orders/[id]).
  const currentPath = router.asPath.split(/[?#]/)[0];
  const { logout, user } = useAuth();

  const links = (menuItems ?? []).map((item) => ({
    href: item.slug.startsWith("/") ? item.slug : `/${item.slug}`,
    label: item.title,
    icon: <Image src={item.full_path.icon} alt="" width={20} height={20} unoptimized className="h-5 w-5 dark:brightness-0 dark:invert" />,
  }));
  // Added here because a phone's header has no bell of its own.
  if (links.length > 0 && !links.some((link) => link.href === `${HOME}/notifications`)) {
    links.push({ href: `${HOME}/notifications`, label: isArabic ? "الإشعارات" : "Notifications", icon: <BellIcon className="h-5 w-5" aria-hidden="true" /> });
  }
  // Not a CMS menu item: only shown to customers the admin gave reseller API access.
  if (user?.api_enabled) {
    links.push({ href: `${HOME}/api-keys`, label: isArabic ? "مفاتيح API" : "API keys", icon: <KeyIcon className="h-5 w-5" aria-hidden="true" /> });
  }

  return (
    <nav aria-label={isArabic ? "حسابي" : "My account"} className="w-full">
      <ul className="grid fit-cols-3 gap-2 md:flex md:flex-wrap xl:flex-col">
        {links.map(({ href, label, icon }) => {
          // An order's own page belongs to "My orders", a payment method's to "Add credits".
          const isCurrent = currentPath === href || (href !== HOME && currentPath.startsWith(`${href}/`));
          return (
            <li key={href} className="min-w-0">
              <Link
                href={href}
                aria-current={currentPath === href ? "page" : isCurrent ? "true" : undefined}
                className={clsx(
                  "press flex h-full min-h-[56px] flex-col items-center justify-center gap-1 rounded-lg px-1 py-2 text-center text-[0.8125rem] font-semibold leading-tight",
                  "md:min-h-[44px] md:flex-row md:gap-2 md:px-3 md:text-sm xl:justify-start xl:text-start",
                  isCurrent
                    ? "bg-app-red/10 text-app-red dark:bg-white/15 dark:text-white"
                    : "bg-gray-100 text-app-black hover:bg-gray-200 dark:bg-white/5 dark:text-white dark:hover:bg-white/10 xl:bg-transparent dark:xl:bg-transparent"
                )}
              >
                {icon}
                <span className="max-w-full break-words">{label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
      {/* Smaller screens have Log out in the menu. */}
      <button
        type="button"
        onClick={logout}
        className="press mt-4 hidden min-h-[44px] w-full items-center gap-2 border-t border-gray-200 px-3 pt-4 text-sm font-semibold text-app-black hover:text-app-red dark:border-gray-700 dark:text-white xl:flex"
      >
        <ArrowRightOnRectangleIcon className="h-5 w-5 rtl:rotate-y-180" aria-hidden="true" />
        {logoutButton}
      </button>
    </nav>
  );
}
