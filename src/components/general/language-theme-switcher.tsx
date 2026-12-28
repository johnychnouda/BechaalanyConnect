import React from "react";
import { useRouter } from "next/router";
import clsx from "clsx";
import { useGlobalContext } from "@/context/GlobalContext";

const LANGUAGES = [
  { code: "en", fallback: "English" },
  { code: "ar", fallback: "العربية" },
] as const;

/** `isMobileMenu`: inside the drawer, on a plain background instead of the red bar. */
export default function LanguageThemeSwitcher({ isMobileMenu, setIsMobileMenuOpen }: { isMobileMenu?: boolean, setIsMobileMenuOpen?: (isOpen: boolean) => void }) {
  const { generalData } = useGlobalContext();
  const router = useRouter();

  const changeLocale = (locale: string) => {
    setIsMobileMenuOpen?.(false);
    if (locale !== router.locale) router.push(router.asPath, undefined, { locale });
  };

  return (
    <div className="flex items-center gap-[3px] sm:gap-[5px] md:gap-[7px]">
      {LANGUAGES.map(({ code, fallback }, index) => {
        const isActive = router.locale === code;
        return (
          <React.Fragment key={code}>
            {index > 0 && (
              <span aria-hidden="true" className={clsx("h-[14px] w-[1px]", isMobileMenu ? "bg-app-red" : "bg-app-white")} />
            )}
            <button
              type="button"
              lang={code}
              aria-current={isActive ? "true" : undefined}
              onClick={() => changeLocale(code)}
              className={clsx(
                "text-[14px] rounded-sm underline-offset-4",
                isMobileMenu ? "min-h-[44px] px-3" : "min-h-[28px] min-w-[28px] px-1",
                isActive && "font-bold underline",
                !isMobileMenu && "text-app-white focus-visible:outline-white",
                isMobileMenu && (isActive ? "text-app-red" : "text-app-black dark:text-app-white")
              )}
            >
              {generalData?.locale?.[code]?.title || fallback}
            </button>
          </React.Fragment>
        );
      })}
    </div>
  );
}
