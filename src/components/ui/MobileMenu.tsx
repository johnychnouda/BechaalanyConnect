import React, { useCallback, useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/router";
import { ArrowRightOnRectangleIcon, BellIcon, XMarkIcon } from "@heroicons/react/24/outline";
import NavigationMenu from "./navigation-menu";
import Balance from "./balance";
import { UnreadBadge } from "./notification";
import { Button } from "./primitives";
import LanguageThemeSwitcher from "../general/language-theme-switcher";
import ThemeSwitcher from "../general/theme-switcher";
import { useAccountLinks } from "@/hooks/use-account-links";
import { useFocusTrap } from "@/hooks/use-focus-trap";
import { useSwipeToClose } from "@/hooks/use-swipe-to-close";
import { useAuth } from "@/context/AuthContext";
import { GeneralDataType } from "@/types/globalData.type";

const ROW = "press flex min-h-[44px] w-full items-center gap-3 rounded-lg px-3 text-start font-semibold text-app-black hover:bg-gray-100 dark:text-white dark:hover:bg-white/10";

interface MobileMenuProps {
    isMobileMenuOpen: boolean;
    setIsMobileMenuOpen: (open: boolean) => void;
    isRTL: boolean;
    generalData: GeneralDataType | null;
    isAuthenticated: boolean;
    user: object | null;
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
    const accountLinks = useAccountLinks();
    const t = (en: string, ar: string) => (isRTL ? ar : en);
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
                aria-label={t("Menu", "القائمة")}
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
                <div className="flex items-center justify-between">
                    <p className="px-3 text-lg font-bold text-app-black dark:text-white">{t("Menu", "القائمة")}</p>
                    <button type="button" onClick={close} aria-label={t("Close menu", "إغلاق القائمة")} className="press flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-app-black hover:bg-gray-100 dark:text-white dark:hover:bg-white/10">
                        <XMarkIcon className="h-6 w-6" aria-hidden="true" />
                    </button>
                </div>

                {isAuthenticated && user && (
                    <div className="rounded-2xl bg-gray-100 p-4 dark:bg-white/10">
                        <p className="text-sm text-gray-700 dark:text-gray-200">{t("Your balance", "رصيدك")}</p>
                        <Balance large />
                        {isApproved && (
                            <Button href="/account-dashboard/add-credits" onClick={close} className="mt-2 w-full">
                                {t("Add credits", "إضافة رصيد")}
                            </Button>
                        )}
                    </div>
                )}

                <NavigationMenu isMobile onNavigate={close} />

                {isAuthenticated ? (
                    <ul aria-label={t("My account", "حسابي")} className="border-t border-gray-200 pt-3 dark:border-gray-700">
                        {accountLinks.map(({ href, label, Icon }) => (
                            <li key={href}>
                                <Link href={href} onClick={close} className={ROW}>
                                    <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
                                    {label}
                                </Link>
                            </li>
                        ))}
                        <li>
                            <Link href="/account-dashboard/notifications" onClick={close} className={ROW}>
                                <BellIcon className="h-5 w-5 shrink-0" aria-hidden="true" />
                                {t("Notifications", "الإشعارات")}
                                {count > 0 && <UnreadBadge count={count} className="ms-auto" />}
                            </Link>
                        </li>
                        <li>
                            <button type="button" onClick={() => { logout(); router.push(router.locale === "ar" ? "/ar" : "/"); }} className={ROW}>
                                <ArrowRightOnRectangleIcon className="h-5 w-5 shrink-0 rtl:rotate-y-180" aria-hidden="true" />
                                {generalData?.settings.logout_button || t("Log out", "تسجيل الخروج")}
                            </button>
                        </li>
                    </ul>
                ) : (
                    <div className="flex flex-col gap-2">
                        <Button href="/auth/signup" onClick={close}>{generalData?.settings.create_account_button || t("Create account", "إنشاء حساب")}</Button>
                        <Button href="/auth/signin" variant="outline" onClick={close}>{generalData?.settings.login_button || t("Log in", "تسجيل الدخول")}</Button>
                    </div>
                )}

                <div className="mt-auto flex items-center justify-between border-t border-gray-200 pt-2 dark:border-gray-700">
                    <LanguageThemeSwitcher isMobileMenu={true} setIsMobileMenuOpen={setIsMobileMenuOpen} />
                    <ThemeSwitcher />
                </div>
            </div>
        </>
    );
};

export default MobileMenu;
