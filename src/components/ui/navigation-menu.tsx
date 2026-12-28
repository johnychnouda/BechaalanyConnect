import Link from "next/link";
import Image from "next/image";
import { clsx } from "clsx";
import { useRouter } from "next/router";
import { useGlobalContext } from "@/context/GlobalContext";
import { calmTitle } from "@/utils/calm-title";

/** The CMS menu: words in the desktop bar, and rows with their icon in the phone menu. */
export default function NavigationMenu({ isMobile = false, onNavigate }: { isMobile?: boolean; onNavigate?: () => void }) {
  const { generalData } = useGlobalContext();
  const { asPath, locale } = useRouter();
  const path = asPath.split(/[?#]/)[0];

  return (
    <nav aria-label={locale === "ar" ? "القائمة الرئيسية" : "Main menu"} className="min-w-0">
      <ul className={isMobile ? "flex flex-col" : "flex items-center gap-1"}>
        {generalData?.menu_items.map((item) => {
          const href = item.slug.startsWith("/") ? item.slug : `/${item.slug}`;
          const isCurrent = path === href || path.startsWith(`${href}/`);
          return (
            <li key={item.slug}>
              <Link
                href={href}
                onClick={onNavigate}
                aria-current={path === href ? "page" : isCurrent ? "true" : undefined}
                className={clsx(
                  "press flex min-h-[44px] items-center whitespace-nowrap px-3 font-semibold hover:bg-gray-100 dark:hover:bg-white/10",
                  isMobile ? "gap-3 rounded-lg" : "rounded-full text-[15px]",
                  isCurrent ? "text-app-red" : "text-app-black dark:text-white"
                )}
              >
                {isMobile && (
                  <Image src={item.full_path.icon} alt="" width={20} height={20} unoptimized className="h-5 w-5 object-contain brightness-0 dark:invert" />
                )}
                {/* calmTitle keeps US as a country; "About us" is not one. */}
                {calmTitle(item.title).replace(/ US$/, " us")}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
