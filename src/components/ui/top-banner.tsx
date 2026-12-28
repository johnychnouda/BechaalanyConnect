import { safeUrl } from '@/utils/safe-url';
import React, { PropsWithChildren } from "react";
import SocialIcon from "./social-icon";
import LanguageThemeSwitcher from "../general/language-theme-switcher";
import ThemeSwitcher from "../general/theme-switcher";
import { useGlobalContext } from "@/context/GlobalContext";

export default function TopBanner({ children }: PropsWithChildren) {
  const { generalData } = useGlobalContext();

  //remove spacing from whatsapp number
  const whatsappNumber = generalData?.settings.whatsapp_number?.replace(/\s/g, '');

  return (
    <>
      <section className="flex bg-app-red px-4 sm:px-4 md:px-8 lg:px-8">
        {/* min-h: the same bar height before and after the site settings arrive. */}
        <div className="flex items-center w-full min-h-[44px] xl:min-h-[36px]">
          {whatsappNumber && (
            <a
              href={`https://wa.me/${whatsappNumber}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex min-h-[44px] items-center gap-2 text-[13px] font-semibold text-app-white hover:underline focus-visible:outline-white xl:min-h-[36px] xl:text-sm"
            >
              <SocialIcon url={`https://wa.me/${whatsappNumber}`} className="h-[18px] w-[18px]" />
              <bdi dir="ltr">+{whatsappNumber}</bdi>
            </a>
          )}

          <div className="-me-3 ms-auto flex items-center xl:me-0">
            {generalData?.social_links.map((social) => (
              <a
                key={social.url}
                href={safeUrl(social.url)}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={social.title}
                className="press flex h-[44px] w-[44px] items-center justify-center rounded-full text-app-white hover:bg-white/15 focus-visible:outline-white xl:h-[36px] xl:w-[36px]"
              >
                <SocialIcon url={social.url} fallback={social.full_path.icon} className="h-[18px] w-[18px]" />
              </a>
            ))}
            <div className="ms-3 hidden items-center gap-2 border-s border-white/40 ps-3 xl:flex">
              <LanguageThemeSwitcher />
              <ThemeSwitcher onRed />
            </div>
          </div>
        </div>
      </section>
      {children}
    </>
  );
}
