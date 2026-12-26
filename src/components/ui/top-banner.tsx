import { safeUrl } from '@/utils/safe-url';
import { WhatsappWhiteIcon } from "@/assets/icons/whatsapp-white.icon";
import React, { PropsWithChildren } from "react";
import ButtonLink from "./button-link";
import LanguageThemeSwitcher from "../general/language-theme-switcher";
import { useGlobalContext } from "@/context/GlobalContext";
import Image from "next/image";

export default function TopBanner({ children }: PropsWithChildren) {
  const { generalData } = useGlobalContext();

  //remove spacing from whatsapp number
  const whatsappNumber = generalData?.settings.whatsapp_number?.replace(/\s/g, '');

  return (
    <>
      <section className="flex bg-app-red py-1.5 sm:py-2 px-4 sm:px-4 md:px-8 lg:px-8">
        {/* min-h: the same bar height before and after the site settings arrive. */}
        <div className="flex items-center w-full min-h-[19px] sm:min-h-[21px] md:min-h-[22px]">
          {/* Phone number section */}
          {whatsappNumber && <a href={`https://wa.me/${whatsappNumber}`} target="_blank" rel="noopener noreferrer">
            <div className="flex rtl:flex-row-reverse items-center gap-1 sm:gap-1.5 md:gap-2 py-0.5">

              <div className="flex items-center w-[15px] h-[15px] sm:w-[17px] sm:h-[17px] md:w-[18px] md:h-[18px]">
                <WhatsappWhiteIcon />
              </div>
              <div className="flex items-center text-app-white font-semibold text-[11px] sm:text-[13px] md:text-[15px] leading-none h-[15px] sm:h-[17px] md:h-[18px] p-0">
                <bdi dir="ltr">+{whatsappNumber}</bdi>
              </div>
            </div>
          </a>}

          {/* Social icons and language switcher */}
          <div className="flex rtl:flex-row-reverse items-center gap-2 sm:gap-1.5 md:gap-2 py-0.5 ms-auto">
            {generalData?.social_links.map((social, index) => (
              <ButtonLink target="_blank" href={safeUrl(social.url)} key={index} className="hover:opacity-80 transition-opacity flex items-center p-0">
                <div className="flex items-center w-[15px] h-[15px] sm:w-[17px] sm:h-[17px] md:w-[18px] md:h-[18px]">
                  <Image src={social.full_path.icon} alt={social.title} width={20} height={20} />
                </div>
              </ButtonLink>
            ))}
            <div className="items-center ms-2 h-[18px] hidden xl:flex">
              <LanguageThemeSwitcher />
            </div>
          </div>
        </div>
      </section>
      {children}
    </>
  );
}
