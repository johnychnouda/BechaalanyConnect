import React, { useEffect, useState } from 'react';
import clsx from 'clsx';
import { useRouter } from 'next/router';
import styles from './whatsapp-button.module.css';
import { useGlobalContext } from '@/context/GlobalContext';
import { useLanguage } from '@/hooks/use-language';

/** Pages that are one form: the button would sit on top of a field or its submit button. */
const FORM_PAGES = [
  '/auth/',
  '/reset-password/',
  '/email-verification/',
  '/account-verification',
  '/account-dashboard/add-credits/',
  '/account-dashboard/account-settings',
  '/account-dashboard/api-keys',
  '/contact-us',
  // Has the same link under its Buy button.
  '/categories/[category]/[subcategory]/[productId]',
];

/** True once the visitor scrolls back up, false again while they scroll down or are at the top. */
function useScrolledBackUp(): boolean {
  const [scrolledUp, setScrolledUp] = useState(false);
  useEffect(() => {
    let last = window.scrollY;
    const onScroll = () => {
      const now = window.scrollY;
      // A few pixels are a finger resting on the screen, not a direction.
      if (now > 80 && Math.abs(now - last) < 8) return;
      setScrolledUp(now > 80 && now < last);
      last = now;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
  return scrolledUp;
}

/**
 * The floating link to the same WhatsApp chat as the top bar. On phones it would cover what is
 * being read, so there it shows only on the way back up (and on keyboard focus).
 */
export default function WhatsAppButton() {
  const { generalData } = useGlobalContext();
  const { locale } = useLanguage();
  const { pathname } = useRouter();
  const scrolledUp = useScrolledBackUp();
  const whatsappNumber = generalData?.settings?.whatsapp_number?.replace(/\D/g, '');

  if (FORM_PAGES.some(page => pathname.startsWith(page))) return null;
  if (!whatsappNumber) return null;

  return (
    <a
      href={`https://wa.me/${whatsappNumber}`}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={locale === 'ar' ? 'تواصل معنا عبر واتساب' : 'Chat with us on WhatsApp'}
      className={clsx(
        // Sticky, not fixed: at the end of the page it stops above the footer instead of
        // covering its links. The negative margin keeps it from taking up any height.
        'sticky bottom-6 z-30 -mt-12 mb-0 me-4 self-end transition-opacity duration-200 md:me-8',
        !scrolledUp &&
          'max-lg:pointer-events-none max-lg:opacity-0 max-lg:focus-visible:pointer-events-auto max-lg:focus-visible:opacity-100'
      )}
    >
      <span className={styles.button}>
        <span className={styles.icon}>
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d="M13.601 2.326A7.854 7.854 0 0 0 7.994 0C3.627 0 .068 3.558.064 7.926c0 1.399.366 2.76 1.057 3.965L0 16l4.204-1.102a7.933 7.933 0 0 0 3.79.965h.004c4.368 0 7.926-3.558 7.93-7.93A7.898 7.898 0 0 0 13.6 2.326zM7.994 14.521a6.573 6.573 0 0 1-3.356-.92l-.24-.144-2.494.654.666-2.433-.156-.251a6.56 6.56 0 0 1-1.007-3.505c0-3.626 2.957-6.584 6.591-6.584a6.56 6.56 0 0 1 4.66 1.931 6.557 6.557 0 0 1 1.928 4.66c-.004 3.639-2.961 6.592-6.592 6.592zm3.615-4.934c-.197-.099-1.17-.578-1.353-.646-.182-.065-.315-.099-.445.099-.133.197-.513.646-.627.775-.114.133-.232.148-.43.05-.197-.1-.836-.308-1.592-.985-.59-.525-.985-1.175-1.103-1.372-.114-.198-.011-.304.088-.403.087-.088.197-.232.296-.346.1-.114.133-.198.198-.33.065-.134.034-.248-.015-.347-.05-.099-.445-1.076-.612-1.47-.16-.389-.323-.335-.445-.34-.114-.007-.247-.007-.38-.007a.729.729 0 0 0-.529.247c-.182.198-.691.677-.691 1.654 0 .977.71 1.916.81 2.049.098.133 1.394 2.132 3.383 2.992.47.205.84.326 1.129.418.475.152.904.129 1.246.08.38-.058 1.171-.48 1.338-.943.164-.464.164-.86.114-.943-.049-.084-.182-.133-.38-.232z" />
          </svg>
        </span>
      </span>
    </a>
  );
}
