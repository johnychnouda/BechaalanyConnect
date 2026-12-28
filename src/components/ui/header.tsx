import React, { PropsWithChildren, useCallback, useState } from "react";
import ButtonLink from "./button-link";
import ProfileIcon from "@/assets/icons/profile.icon";
import NavigationMenu from "./navigation-menu";
import ThemeSwitcher from "../general/theme-switcher";
import { useAuth } from "@/context/AuthContext";
import BlurredPrice from "./BlurredPrice";
import Notification from "./notification";
import { useNotificationStore } from "@/store/notification.store";
import { useNotificationCount } from "@/hooks/use-notification-count";
import { useCreditsBalance, useIsCreditsUpdating } from "@/store/credits.store";
import HeaderLogo from "./header-logo";
import { useGlobalContext } from "@/context/GlobalContext";
import { BurgerIcon } from "@/assets/icons/burger.icon";
import { useLanguage } from "@/hooks/use-language";
import { usePresence } from "@/hooks/use-presence";
import MobileMenu from "./MobileMenu";
import SearchModal from "./SearchModal";
import { SearchIcon } from "@/assets/icons/search.icon";
import { LoginIcon } from "@/assets/icons/login.icon";
import { ArrowRightOnRectangleIcon, PlusCircleIcon } from "@heroicons/react/24/outline";

export default function Header({ children }: PropsWithChildren) {
  const { generalData } = useGlobalContext();
  const { isAuthenticated, isApproved, user, logout } = useAuth();
  const { count } = useNotificationStore();
  useNotificationCount();
  const { isRTL } = useLanguage();
  const creditsBalance = useCreditsBalance();
  const isCreditsUpdating = useIsCreditsUpdating();
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const isSearchPresent = usePresence(isSearchOpen);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const closeSearch = useCallback(() => setIsSearchOpen(false), []);
  const accountLabel = isRTL ? "حسابي" : "My account";
  const addCreditsLabel = isRTL ? "إضافة رصيد" : "Add credits";
  const signInLabel = generalData?.settings.login_button || (isRTL ? "تسجيل الدخول" : "Sign in");

  // Was `if (!isMounted) return null`, which blanked the ENTIRE header until
  // hydration on every page load. Only the light/dark logo swap needs
  // `isMounted`, and it lives in HeaderLogo; everything else renders immediately.

  return (
    <>
      {/* Main Header */}
      <header className="sticky top-0 py-1 px-2 sm:px-2 md:px-6 lg:px-8 z-40 sm:py-2 lg:py-3 flex items-center w-full shadow-[0px_4px_4px_0px_rgba(0,0,0,0.1)] bg-background-light dark:bg-background-dark">
        {/* Left: Logo and Theme Switcher. Button sizes are in pixels on purpose: in rem they
            grow with the visitor's text size and squeeze the logo out of the bar. */}
        <div className="flex items-center justify-between xl:justify-center w-full xl:w-auto">
          {/* Burger Icon for Mobile */}
          <button
            className="press xl:hidden flex h-[44px] w-[44px] shrink-0 items-center justify-center rounded-full hover:bg-app-red/10"
            onClick={() => setIsMobileMenuOpen(true)}
            aria-label={isRTL ? "فتح القائمة" : "Open menu"}
            aria-haspopup="dialog"
            aria-expanded={isMobileMenuOpen}
            type="button"
          >
            <BurgerIcon className="text-app-red" />
          </button>
          <HeaderLogo />
          <div className="flex items-center">
            <ThemeSwitcher />

            {/* Mobile-only quick actions: search, balance, profile/login.
                Below `xl` these were previously reachable only by opening the
                burger drawer — this puts the highest-frequency ones (finding
                a product, checking your balance, reaching your account)
                directly on the bar. The full versions still render below,
                `hidden xl:flex`, for desktop. The switch is at `xl`
                because the signed-in bar does not fit below 1280 px. */}
            <div className="flex xl:hidden items-center">
              <button
                type="button"
                className="press flex items-center justify-center w-[44px] h-[44px] rounded-full text-app-red hover:bg-app-red/10"
                onClick={() => setIsSearchOpen(true)}
                aria-label={isRTL ? "بحث" : "Search"}
              >
                <SearchIcon className="w-5 h-5 text-app-red" />
              </button>
              {isAuthenticated ? (
                <>
                  {user && (
                    <BlurredPrice
                      price={creditsBalance || user.credits_balance || 0}
                      className={`!text-[12px] px-1 ${isCreditsUpdating ? 'opacity-50 transition-opacity' : ''}`}
                    />
                  )}
                  <ButtonLink
                    href="/account-dashboard"
                    aria-label={accountLabel}
                    className="press flex items-center justify-center w-[44px] h-[44px] rounded-full hover:bg-app-red group"
                  >
                    <ProfileIcon className="w-5 h-5 text-app-red group-hover:text-white" />
                  </ButtonLink>
                </>
              ) : (
                <ButtonLink
                  href="/auth/signin"
                  aria-label={signInLabel}
                  className="press flex items-center justify-center w-[44px] h-[44px] rounded-full hover:bg-app-red/10"
                >
                  <LoginIcon width={20} height={20} className="object-contain" aria-hidden="true" />
                </ButtonLink>
              )}
            </div>
          </div>
        </div>

        {/* Center: Navigation Menu (desktop only) */}
        <div className="hidden xl:flex flex-1 justify-center items-center gap-8 min-w-0">
          <NavigationMenu />
        </div>


        {/* Right: User Actions or Auth Buttons */}
        <div className="hidden xl:flex items-center gap-1 ms-auto flex-nowrap min-w-0 max-w-full overflow-x-auto whitespace-nowrap">
          {isAuthenticated ? (
            <>
              <Notification count={count} />
              {user && (
                <div className="flex items-center">
                  <BlurredPrice
                    price={creditsBalance || user.credits_balance || 0}
                    className={isCreditsUpdating ? 'opacity-50 transition-opacity' : ''}
                  />
                  {isApproved && (
                    <ButtonLink
                      href="/account-dashboard/add-credits"
                      aria-label={addCreditsLabel}
                      title={addCreditsLabel}
                      className="press flex h-[44px] w-[44px] items-center justify-center rounded-full text-app-red hover:bg-app-red/10"
                    >
                      <PlusCircleIcon className="h-6 w-6" aria-hidden="true" />
                    </ButtonLink>
                  )}
                </div>
              )}
              <ButtonLink
                href="/account-dashboard"
                aria-label={accountLabel}
                className="press hover:bg-app-red flex h-[44px] w-[44px] shrink-0 items-center justify-center rounded-full group"
              >
                <ProfileIcon className="w-5 h-5 sm:w-5 sm:h-5 text-app-red group-hover:text-white" />
              </ButtonLink>
              <button
                type="button"
                onClick={logout}
                aria-label={generalData?.settings.logout_button}
                title={generalData?.settings.logout_button}
                className="press group flex items-center justify-center gap-1 sm:gap-2 font-semibold text-[11px] md:text-xs bg-app-red text-white border-2 border-app-red rounded-full px-3 min-h-[44px] hover:bg-white hover:text-app-red whitespace-nowrap min-w-0"
              >
                <span>{generalData?.settings.logout_button}</span>
                <ArrowRightOnRectangleIcon className="w-4 h-4 rtl:rotate-y-180" aria-hidden="true" />
              </button>
            </>
          ) : (
            <>
              <ButtonLink
                href="/auth/signup"
                className="press flex items-center justify-center w-[100px] sm:w-[120px] md:w-[140px] mx-auto text-white text-center bg-app-red min-h-[44px] px-2 rounded-full font-bold text-xs border-2 border-app-red hover:bg-white hover:text-app-red whitespace-nowrap"
                style={{ minWidth: "100px" }}
              >
                {generalData?.settings.create_account_button}
              </ButtonLink>
              <ButtonLink
                href="/auth/signin"
                aria-label={signInLabel}
                className="press flex h-[44px] w-[44px] shrink-0 items-center justify-center rounded-full hover:bg-app-red/10"
              >
                <LoginIcon
                  width={18}
                  height={18}
                  className="object-contain"
                  aria-hidden="true"
                />
              </ButtonLink>

            </>
          )}
          <button
            type="button"
            className="press flex items-center justify-center w-[44px] h-[44px] shrink-0 rounded-full hover:bg-app-red/10"
            onClick={() => setIsSearchOpen(true)}
            aria-label={isRTL ? "بحث" : "Search"}
          >
            <SearchIcon className="w-5 h-5 text-app-red" />
          </button>
        </div>
      </header>

      {/* Mobile Sliding Menu & Overlay */}
      <MobileMenu
        isMobileMenuOpen={isMobileMenuOpen}
        setIsMobileMenuOpen={setIsMobileMenuOpen}
        isRTL={isRTL}
        generalData={generalData}
        isAuthenticated={isAuthenticated}
        user={user}
        count={count}
      />

      {isSearchPresent && <SearchModal isOpen={isSearchOpen} onClose={closeSearch} />}

      {children}

    </>
  );
}
