import React, { PropsWithChildren, useCallback, useState } from 'react';
import { Bars3Icon, MagnifyingGlassIcon, UserIcon } from '@heroicons/react/24/outline';
import ButtonLink from './button-link';
import NavigationMenu from './navigation-menu';
import { useAuth } from '@/context/AuthContext';
import AccountMenu from './account-menu';
import Balance from './balance';
import Notification from './notification';
import { useNotificationStore } from '@/store/notification.store';
import { useNotificationCount } from '@/hooks/use-notification-count';
import HeaderLogo from './header-logo';
import { useGlobalContext } from '@/context/GlobalContext';
import { useLanguage } from '@/hooks/use-language';
import { usePresence } from '@/hooks/use-presence';
import MobileMenu from './MobileMenu';
import SearchModal from './SearchModal';

const ICON_BUTTON =
  'press flex h-[44px] w-[44px] shrink-0 items-center justify-center rounded-full text-app-black hover:bg-gray-100 dark:text-white dark:hover:bg-white/10';

export default function Header({ children }: PropsWithChildren) {
  const { generalData } = useGlobalContext();
  const { isAuthenticated, user } = useAuth();
  const { count } = useNotificationStore();
  useNotificationCount();
  const { isRTL } = useLanguage();
  const t = (en: string, ar: string) => (isRTL ? ar : en);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const isSearchPresent = usePresence(isSearchOpen);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const openSearch = () => setIsSearchOpen(true);
  const closeSearch = useCallback(() => setIsSearchOpen(false), []);
  const searchLabel = t('Search products', 'ابحث عن منتجات');
  const unread = isAuthenticated && count > 0;

  return (
    <>
      {/* Sizes are in pixels on purpose: in rem they grow with the visitor's text size and
          squeeze the logo out of the bar. The desktop layout starts at `xl`, because the
          signed-in bar does not fit below 1280 px. */}
      <header className="sticky top-0 z-40 flex min-h-[56px] w-full border-b border-gray-200 bg-background-light dark:border-white/10 dark:bg-background-dark xl:min-h-[72px]">
        {/* Less space at the sides below `xl`: the round buttons there have their own. */}
        <div className="site-width flex items-center gap-1 px-2 md:px-6 xl:gap-6 xl:px-8">
          <button
            className={`${ICON_BUTTON} relative xl:hidden`}
            onClick={() => setIsMobileMenuOpen(true)}
            aria-label={`${t('Open menu', 'فتح القائمة')}${unread ? `. ${t('Unread notifications', 'إشعارات غير مقروءة')}: ${count}` : ''}`}
            aria-haspopup="dialog"
            aria-expanded={isMobileMenuOpen}
            type="button"
          >
            <Bars3Icon className="h-[26px] w-[26px]" aria-hidden="true" />
            {/* The bell itself is inside the menu here. */}
            {unread && (
              <span className="absolute end-1.5 top-2.5 h-2.5 w-2.5 rounded-full border-2 border-background-light bg-app-red dark:border-background-dark" />
            )}
          </button>
          <HeaderLogo />
          <div className="hidden min-w-0 xl:block">
            <NavigationMenu />
          </div>

          <div className="ms-auto flex shrink-0 items-center gap-1 xl:gap-2">
            <button
              type="button"
              className={`${ICON_BUTTON} xl:hidden`}
              onClick={openSearch}
              aria-label={searchLabel}
            >
              <MagnifyingGlassIcon className="h-6 w-6" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={openSearch}
              className="press hidden h-[44px] w-[220px] items-center gap-2 rounded-full border border-gray-300 px-4 text-sm text-gray-600 hover:border-gray-500 dark:border-gray-600 dark:text-gray-300 dark:hover:border-gray-400 xl:flex 2xl:w-[300px]"
            >
              <MagnifyingGlassIcon className="h-5 w-5 shrink-0" aria-hidden="true" />
              {searchLabel}
            </button>
            {isAuthenticated ? (
              <>
                <div className="hidden xl:block">
                  <Notification count={count} />
                </div>
                {user && <Balance />}
                {/* Not on the narrowest phones, where a large balance needs the room: it is in the menu too. */}
                <ButtonLink
                  href="/account-dashboard"
                  aria-label={t('My account', 'حسابي')}
                  className={`${ICON_BUTTON} max-[359px]:hidden xl:hidden`}
                >
                  <UserIcon className="h-6 w-6" aria-hidden="true" />
                </ButtonLink>
                <div className="hidden xl:block">
                  <AccountMenu />
                </div>
              </>
            ) : (
              <>
                <ButtonLink
                  href="/auth/signin"
                  className="press flex min-h-[44px] items-center whitespace-nowrap rounded-full px-3 text-sm font-semibold text-app-black hover:bg-gray-100 dark:text-white dark:hover:bg-white/10"
                >
                  {generalData?.settings.login_button || t('Log in', 'تسجيل الدخول')}
                </ButtonLink>
                <ButtonLink
                  href="/auth/signup"
                  className="press hidden min-h-[44px] items-center whitespace-nowrap rounded-full bg-app-red px-5 text-sm font-semibold text-white hover:bg-app-red-hover sm:flex"
                >
                  {generalData?.settings.create_account_button || t('Create account', 'إنشاء حساب')}
                </ButtonLink>
              </>
            )}
          </div>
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
