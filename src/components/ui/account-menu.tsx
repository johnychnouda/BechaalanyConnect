import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/router";
import { ArrowRightOnRectangleIcon, ChevronDownIcon, UserIcon } from "@heroicons/react/24/outline";
import { useAuth } from "@/context/AuthContext";
import { useGlobalContext } from "@/context/GlobalContext";
import { useAccountLinks } from "@/hooks/use-account-links";
import { useLanguage } from "@/hooks/use-language";

const ROW = "flex min-h-[44px] w-full items-center gap-3 rounded-lg px-3 text-sm font-medium text-app-black hover:bg-gray-100 dark:text-white dark:hover:bg-white/10";

/** Desktop: the account pages and Log out, under one button. Phones have them in the menu. */
export default function AccountMenu() {
  const { user, logout } = useAuth();
  const { generalData } = useGlobalContext();
  const { isRTL } = useLanguage();
  const links = useAccountLinks();
  const { asPath } = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => setIsOpen(false), [asPath]);

  useEffect(() => {
    if (!isOpen) return;
    const leave = (event: Event) => {
      if (!rootRef.current?.contains(event.target as Node)) setIsOpen(false);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setIsOpen(false);
      buttonRef.current?.focus();
    };
    document.addEventListener("pointerdown", leave);
    document.addEventListener("focusin", leave);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", leave);
      document.removeEventListener("focusin", leave);
      document.removeEventListener("keydown", escape);
    };
  }, [isOpen]);

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setIsOpen((open) => !open)}
        aria-expanded={isOpen}
        aria-controls="account-menu"
        aria-label={isRTL ? "حسابي" : "My account"}
        className="press flex h-[44px] items-center gap-1 rounded-full px-2.5 text-app-black hover:bg-gray-100 dark:text-white dark:hover:bg-white/10"
      >
        <UserIcon className="h-6 w-6" aria-hidden="true" />
        <ChevronDownIcon className={`h-4 w-4 ${isOpen ? "rotate-180" : ""}`} aria-hidden="true" />
      </button>
      {isOpen && (
        <div
          id="account-menu"
          className="absolute end-0 top-full z-50 mt-2 w-64 rounded-xl border border-gray-200 bg-background-light p-2 shadow-lg dark:border-gray-700 dark:bg-background-dark"
        >
          {user?.name && (
            <p className="truncate px-3 pb-2 pt-1 text-sm text-gray-600 dark:text-gray-300"><bdi>{user.name}</bdi></p>
          )}
          <ul>
            {links.map(({ href, label, Icon }) => (
              <li key={href}>
                <Link href={href} className={ROW} onClick={() => setIsOpen(false)}>
                  <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
                  {label}
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-2 border-t border-gray-200 pt-2 dark:border-gray-700">
            <button type="button" onClick={logout} className={ROW}>
              <ArrowRightOnRectangleIcon className="h-5 w-5 shrink-0 rtl:rotate-y-180" aria-hidden="true" />
              {generalData?.settings.logout_button || (isRTL ? "تسجيل الخروج" : "Log out")}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
