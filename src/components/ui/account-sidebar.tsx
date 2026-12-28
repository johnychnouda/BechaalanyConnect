import React from "react";
import Link from "next/link";
import { useRouter } from "next/router";
import { useAuth } from '@/context/AuthContext';
import {
  ArrowRightOnRectangleIcon,
  KeyIcon
} from '@heroicons/react/24/outline';
import { DashboardMenuItem } from "@/types/Dashboard.type";
import Image from "next/image";
import { useLanguage } from "@/hooks/use-language";

export default function AccountSidebar({ menuItems, logoutButton }: { onClose?: () => void, menuItems: DashboardMenuItem[] | null, logoutButton: string | null }) {
  // Not usePathname(): it is null on the first render of a dynamic page (my-orders/[id]).
  const currentPath = useRouter().asPath.split(/[?#]/)[0];
  const { logout, user } = useAuth();
  const { locale } = useLanguage();

  const links = menuItems?.map((item) => ({
    href: item.slug.startsWith('/') ? item.slug : `/${item.slug}`,
    label: item.title,
    icon: item.full_path.icon
  }));
  const SidebarContent = () => (
    <>
      {/* Title */}
      <div className="px-4 py-3">
        <span className="font-semibold text-[16px] leading-[20px] text-app-red">{locale === 'en' ? 'My Account' : 'حسابي'}</span>
      </div>
      {/* Links Container */}
      <div className="flex flex-row xl:flex-col items-start w-full px-2 gap-2 xl:gap-2 whitespace-nowrap overflow-x-auto max-w-full scrollbar-thin scrollbar-thumb-app-red/30 xl:whitespace-normal xl:overflow-visible xl:max-w-none">
        {links?.map((link, index) => (
          <Link href={link.href} key={index}>
            <div className={`flex items-center justify-center gap-1 px-3 min-h-[44px] rounded-lg transition-all duration-200 ${currentPath === link.href || (currentPath.includes('add-credits') && link.href.includes('add-credits'))
              ? 'bg-app-red/10 text-app-red dark:text-white'
              : 'text-[#070707] hover:bg-app-red/5 hover:text-app-red dark:text-white'
              }`}>
              <Image src={link.icon} alt="" width={16} height={16} />
              <span className="text-[13px] leading-[16px] font-semibold">
                {link.label}
              </span>
            </div>
          </Link>
        ))}
        {/* Not a CMS menu item: only shown to customers the admin gave reseller API access. */}
        {user?.api_enabled && (
          <Link href="/account-dashboard/api-keys">
            <div className={`flex items-center justify-center gap-1 px-3 min-h-[44px] rounded-lg transition-all duration-200 ${currentPath === '/account-dashboard/api-keys'
              ? 'bg-app-red/10 text-app-red dark:text-white'
              : 'text-[#070707] hover:bg-app-red/5 hover:text-app-red dark:text-white'
              }`}>
              <KeyIcon className="w-4 h-4" />
              <span className="text-[13px] leading-[16px] font-semibold">
                {locale === 'ar' ? 'مفاتيح API' : 'API keys'}
              </span>
            </div>
          </Link>
        )}
      </div>
      {/* Logout Section */}
      <div className="hidden lg:flex mt-4 pt-3 border-t border-[#070707]/20 w-full pb-8 mb-0 flex-col items-center">
        <button
          onClick={logout}
          className="group flex items-center justify-center gap-2 font-semibold text-[13px] bg-app-red text-white border border-app-red rounded-lg px-4 min-h-[44px] transition-all duration-200 hover:bg-white hover:text-app-red hover:border-app-red shadow-sm"
        >
          {logoutButton}
          <ArrowRightOnRectangleIcon className="w-4 h-4 text-white group-hover:text-app-red rtl:rotate-y-180" />
        </button>
      </div>
    </>
  );

  return (
    <>
      {/* Mobile/Tablet Version */}
      <div className="flex flex-col items-start w-full h-full p-0 xl:hidden dark:bg-[rgba(255,255,255,0.12)] dark:rounded-2xl">
        <SidebarContent />
      </div>
      {/* Desktop Version */}
      <div className="hidden xl:flex flex-col items-start w-full h-full p-0">
        <div className="w-full">
          <SidebarContent />
        </div>
      </div>
    </>
  );
} 