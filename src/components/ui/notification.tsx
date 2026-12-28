import Link from "next/link";
import { BellIcon } from "@heroicons/react/24/outline";
import { useLanguage } from "@/hooks/use-language";

/** The bell in the desktop bar, with the number of unread notifications. */
export default function Notification({ count = 0 }: { count?: number }) {
  const { isRTL } = useLanguage();
  const label = isRTL ? "الإشعارات" : "Notifications";
  return (
    <Link
      href="/account-dashboard/notifications"
      aria-label={count > 0 ? `${label} (${count})` : label}
      title={label}
      className="press relative flex h-[44px] w-[44px] shrink-0 items-center justify-center rounded-full text-app-black hover:bg-gray-100 dark:text-white dark:hover:bg-white/10"
    >
      <BellIcon className="h-6 w-6" aria-hidden="true" />
      {count > 0 && <UnreadBadge count={count} className="absolute end-0.5 top-0.5" />}
    </Link>
  );
}

export function UnreadBadge({ count, className = "" }: { count: number; className?: string }) {
  return (
    <span className={`flex h-5 min-w-[20px] items-center justify-center rounded-full bg-app-red px-1 text-[11px] font-bold leading-none text-white ${className}`}>
      {count > 99 ? "99+" : count}
    </span>
  );
}
