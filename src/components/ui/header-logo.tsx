import Image from "next/image";
import ButtonLink from "./button-link";
import { useGlobalContext } from "@/context/GlobalContext";
import { useAppTheme } from "@/hooks/use-app-theme";
import { useIsMounted } from "@/hooks/use-is-mounted";
import { useLanguage } from "@/hooks/use-language";
import styles from "./header-logo.module.css";

/**
 * The header logo: a link home that looks clickable. It fades in once on load, then
 * "breathes" slowly and endlessly with a soft glow (see the CSS module).
 *
 * - The accessible name is on the link, in the page language, and the image is
 *   decorative, so the name never depends on the theme or on the CMS logo existing.
 * - The animations sit on the `.lift` wrapper, not the <Image>: the light/dark swap
 *   remounts the image after hydration (next-themes does not know the theme during
 *   SSR) and would otherwise replay them.
 * - No class below contains `bg-`, `text-` or `border-`: globals.css's theme
 *   transition rule matches those substrings and would fight this motion.
 */
export default function HeaderLogo() {
  const { generalData } = useGlobalContext();
  const { theme } = useAppTheme();
  const isMounted = useIsMounted();
  const { isRTL } = useLanguage();

  const paths = generalData?.settings?.full_path;
  const src = isMounted && theme === "dark" ? paths?.dark_mode_logo : paths?.logo;
  const label = isRTL ? "بشعلاني كونكت – الصفحة الرئيسية" : "Bechaalany Connect – Home";

  return (
    <ButtonLink
      href="/"
      aria-label={label}
      className={`${styles.link} w-[100px] sm:w-[150px] xl:w-[200px] min-w-0 rounded-lg`}
    >
      <span className={styles.lift}>
        <span className={styles.glow} aria-hidden="true" />
        {src ? (
          <Image src={src} alt="" width={160} height={55} className={styles.img} />
        ) : (
          // Same space as the logo, so the page does not move when it arrives.
          <span className="block w-[160px] max-w-full aspect-[135/46]" />
        )}
      </span>
    </ButtonLink>
  );
}
