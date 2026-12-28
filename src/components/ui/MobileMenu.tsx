import React, { useCallback, useEffect, useRef, useState } from "react";
import NavigationMenu from "./navigation-menu";
import ButtonLink from "./button-link";
import { Button } from "./primitives";
import LanguageThemeSwitcher from "../general/language-theme-switcher";
import ThemeSwitcher from "../general/theme-switcher";
import Notification from "./notification";
import BlurredPrice from "./BlurredPrice";
import ProfileIcon from "@/assets/icons/profile.icon";
import { ArrowRightOnRectangleIcon } from "@heroicons/react/24/outline";
import { useFocusTrap } from "@/hooks/use-focus-trap";
import { useSwipeToClose } from "@/hooks/use-swipe-to-close";
import { useAuth } from "@/context/AuthContext";
import { useRouter } from "next/router";
import { SearchIcon } from "@/assets/icons/search.icon";
import { useCreditsBalance } from "@/store/credits.store";
import { GeneralDataType } from "@/types/globalData.type";

interface MobileMenuProps {
    isMobileMenuOpen: boolean;
    setIsMobileMenuOpen: (open: boolean) => void;
    isRTL: boolean;
    generalData: GeneralDataType | null;
    isAuthenticated: boolean;
    user: { credits_balance?: number } | null;
    count: number;
}

const MobileMenu: React.FC<MobileMenuProps> = ({
    isMobileMenuOpen,
    setIsMobileMenuOpen,
    isRTL,
    generalData,
    isAuthenticated,
    user,
    count,
}) => {

    const { logout, isApproved } = useAuth();
    const router = useRouter();
    const creditsBalance = useCreditsBalance();
    const [mobileSearch, setMobileSearch] = useState("");
    const panelRef = useRef<HTMLDivElement>(null);
    const backdropRef = useRef<HTMLDivElement>(null);
    const close = useCallback(() => setIsMobileMenuOpen(false), [setIsMobileMenuOpen]);

    useFocusTrap(panelRef, isMobileMenuOpen, close);
    useSwipeToClose(panelRef, backdropRef, isMobileMenuOpen, isRTL ? "right" : "left", close);

    // The burger is gone from `xl` up, so a menu left open there (rotating a tablet,
    // widening the window) would hold the focus with nothing on screen to explain it.
    useEffect(() => {
        const wide = window.matchMedia("(min-width: 1280px)");
        wide.addEventListener("change", close);
        return () => wide.removeEventListener("change", close);
    }, [close]);

    // Handle search submit
    const handleMobileSearch = (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        if (mobileSearch.trim().length >= 2) {
            setIsMobileMenuOpen(false);
            router.push(`/search?name=${encodeURIComponent(mobileSearch.trim())}`);
            setMobileSearch("");
        }
    };

    return (
        <>
            {/* Overlay.
                Used to toggle `hidden` (display:none) when closed — that
                removes the element from layout on the same frame the close
                is triggered, so opacity never has a chance to transition and
                the fade-out never played. `bg-black/40` is now a constant
                background (the 40% dim it always meant to be); toggling the
                element's own opacity 0/1 both animates the fade AND keeps the
                intended 0.4 peak, since CSS opacity multiplies against the
                background's own alpha. */}
            <div
                ref={backdropRef}
                className={`xl:hidden fixed inset-0 z-50 bg-black/40 transition-opacity duration-300 ${isMobileMenuOpen ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"}`}
                onClick={() => setIsMobileMenuOpen(false)}
            />
            {/* Sliding Menu. It must stay opaque while closed: hiding it there would hide the
                slide-out. The shadow goes, since it would show along the screen edge. */}
            {/* `inert` while closed: the drawer stays in the page for its slide-out, and
                without it Tab walked through every invisible link. */}
            {/* A new element per side: a language switch moves the closed drawer to the other
                edge, and the same element would slide across the whole screen to get there. */}
            <div
                key={isRTL ? "rtl" : "ltr"}
                ref={panelRef}
                data-mobile-menu
                role="dialog"
                aria-modal="true"
                aria-label={isRTL ? "القائمة" : "Menu"}
                {...(isMobileMenuOpen ? {} : { inert: "" as unknown as boolean })}
                className={`${isMobileMenuOpen ? 'shadow-lg' : ''} fixed top-0 z-50 h-full xl:hidden w-4/5 max-w-xs bg-background-light dark:bg-background-dark touch-pan-y transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)]
          ${isRTL ? "right-0" : "left-0"}
          ${isMobileMenuOpen
                    ? "translate-x-0"
                    : isRTL
                        ? "translate-x-full"
                        : "-translate-x-full"
                }
          flex flex-col p-4 gap-4 overflow-y-auto`}>
                {/* Close Button */}
                <button
                    className="press self-end flex h-11 w-11 shrink-0 items-center justify-center rounded-full hover:bg-app-red/10"
                    onClick={() => setIsMobileMenuOpen(false)}
                    aria-label={isRTL ? "إغلاق القائمة" : "Close menu"}
                    type="button"
                >
                    <span className="text-2xl">&times;</span>
                </button>
                {isAuthenticated && (
                    <div className="flex items-center justify-center w-full gap-2">
                        <Notification
                            count={count}
                            onClick={() => setIsMobileMenuOpen(false)}
                        />
                        {user && <BlurredPrice price={creditsBalance || user.credits_balance || 0} />}
                        <ButtonLink
                            onClick={() => {
                                setIsMobileMenuOpen(false);
                            }}
                            href="/account-dashboard"
                            aria-label={isRTL ? "حسابي" : "My account"}
                            className="press hover:bg-app-red flex h-11 w-11 items-center justify-center rounded-full group"
                        >
                            <ProfileIcon className="w-5 h-5 sm:w-6 sm:h-6 text-app-red group-hover:text-white" />
                        </ButtonLink>
                    </div>
                )
                }
                {isApproved && (
                    <div className="grid grid-cols-2 gap-2">
                        <Button href="/account-dashboard/add-credits" onClick={close} className="!px-2">
                            {isRTL ? "إضافة رصيد" : "Add credits"}
                        </Button>
                        <Button href="/account-dashboard/my-orders" variant="outline" onClick={close} className="!px-2">
                            {isRTL ? "طلباتي" : "My orders"}
                        </Button>
                    </div>
                )}

                {/* Search */}
                <form className="flex items-center justify-center w-full" onSubmit={handleMobileSearch}>
                    <input
                        type="text"
                        className="w-full min-w-0 min-h-[44px] px-3 border border-gray-300 dark:border-gray-600 rounded bg-transparent text-app-black dark:text-white placeholder:text-gray-500 dark:placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-app-red text-base"
                        placeholder={`${router.locale === 'ar' ? 'ابحث عن منتجات...' : 'Search products...'}`}
                        aria-label={isRTL ? "ابحث عن منتجات" : "Search products"}
                        value={mobileSearch}
                        onChange={e => setMobileSearch(e.target.value)}
                    />
                    <button
                        type="submit"
                        className="press ms-2 flex h-11 w-11 shrink-0 items-center justify-center bg-app-red text-white rounded hover:bg-app-red/90 text-xs"
                        aria-label={isRTL ? "بحث" : "Search"}
                    >
                        <SearchIcon className="w-4 h-4 text-white" />
                    </button>
                </form>

                {/* Navigation Menu */}
                <NavigationMenu isMobile={true} setIsMobileMenuOpen={setIsMobileMenuOpen} className="flex-col gap-2" />
                {
                    !isAuthenticated ? (
                        <div className="flex flex-col gap-2 mt-4">
                            <ButtonLink
                                href="/auth/signup"
                                className="press flex items-center justify-center w-full text-white text-center bg-app-red min-h-[44px] px-4 rounded-full font-bold text-sm border-2 border-app-red hover:bg-white hover:text-app-red whitespace-nowrap"
                                onClick={() => setIsMobileMenuOpen(false)}
                            >
                                {generalData?.settings.create_account_button}
                            </ButtonLink>
                            <ButtonLink
                                href="/auth/signin"
                                className="press flex items-center justify-center w-full text-app-red text-center bg-white min-h-[44px] px-4 rounded-full font-bold text-sm border-2 border-app-red hover:bg-app-red hover:text-white whitespace-nowrap"
                                onClick={() => setIsMobileMenuOpen(false)}
                            >
                                {generalData?.settings.login_button}
                            </ButtonLink>
                        </div>
                    )
                        :
                        (
                            <div className="flex flex-col gap-2 mt-4">
                                <div className=" pt-4 border-t border-app-black/20 w-full   flex flex-col items-center">
                                    <button
                                        type="button"
                                        onClick={() => { logout(); router.push(router.locale === "ar" ? "/ar" : "/"); }}
                                        className="press group flex items-center justify-center gap-2 font-semibold text-[13px] bg-app-red text-white border border-app-red rounded-lg px-4 min-h-[44px] hover:bg-white hover:text-app-red hover:border-app-red shadow-sm"
                                    >
                                        <ArrowRightOnRectangleIcon className="w-4 h-4" aria-hidden="true" />
                                        <span>{generalData?.settings.logout_button}</span>
                                    </button>
                                </div>
                            </div>
                        )
                }

                <div className="flex items-center justify-center gap-3 w-full text-center py-2 px-4 font-bold text-xs whitespace-nowrap">
                    <LanguageThemeSwitcher isMobileMenu={true} setIsMobileMenuOpen={setIsMobileMenuOpen} />
                    <ThemeSwitcher />
                </div>
            </div>
        </>
    );
};

export default MobileMenu;
