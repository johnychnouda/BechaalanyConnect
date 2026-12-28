import React from "react";
import Image from "next/image";
import { useGlobalContext } from "@/context/GlobalContext";
import { safeUrl } from "@/utils/safe-url";

/** The store's social pages, as on About and Contact. */
export default function SocialLinks() {
  const { generalData } = useGlobalContext();
  return (
    <ul className="-ms-2 flex flex-wrap gap-1">
      {generalData?.social_links.map((social) => (
        <li key={social.url}>
          <a href={safeUrl(social.url)} target="_blank" rel="noopener noreferrer" aria-label={social.title} className="press flex h-11 w-11 items-center justify-center rounded-lg hover:bg-black/5 dark:hover:bg-white/10">
            <Image src={social.full_path.about_icons} alt="" width={25} height={25} unoptimized />
          </a>
        </li>
      ))}
    </ul>
  );
}
