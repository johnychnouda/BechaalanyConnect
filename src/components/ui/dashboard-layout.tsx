import React from 'react';
import AccountSidebar from '@/components/ui/account-sidebar';
import { useGlobalContext } from '@/context/GlobalContext';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { dashboardSettings } = useGlobalContext();
  return (
    <div className="min-h-screen bg-neutral-50 dark:bg-[#1a1a1a]">
      <div className="site-width max-md:px-0 md:max-lg:px-6 md:py-8">
        <div className="flex w-full flex-col border-gray-200 bg-white dark:border-gray-700 dark:bg-background-dark md:rounded-2xl md:border xl:flex-row">
          <aside className="shrink-0 px-4 pt-4 md:px-8 md:pt-8 xl:w-[240px] xl:border-e xl:border-gray-200 xl:px-4 xl:dark:border-gray-700">
            <AccountSidebar
              menuItems={dashboardSettings?.dashboard_menu_items || null}
              logoutButton={dashboardSettings?.dashboard_page_settings?.logout_button || null}
            />
          </aside>
          <div className="flex min-w-0 flex-1 flex-col gap-6 px-4 py-6 md:px-8 md:py-8">
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}
