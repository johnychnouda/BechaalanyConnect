import React from "react";
import { EnvelopeIcon, MapPinIcon, PhoneIcon } from "@heroicons/react/24/outline";
import { safeUrl } from "@/utils/safe-url";

type Props = {
  phone?: string | number | null;
  email?: string | null;
  address?: string | null;
  mapUrl?: string | null;
};

const LINE = "flex min-h-[44px] min-w-0 items-center gap-3 font-medium text-app-black hover:text-app-red dark:text-white";
const ICON = "h-5 w-5 shrink-0 text-app-red";

/** One branch's phone, email and address, each opening the right app. Whatever is not set is left out. */
export default function ContactLines({ phone, email, address, mapUrl }: Props) {
  const digits = String(phone ?? "").replace(/\D/g, "");
  return (
    <div className="flex flex-col">
      {digits && (
        <a href={`tel:+${digits}`} className={LINE}>
          <PhoneIcon className={ICON} aria-hidden="true" />
          <bdi dir="ltr">+{phone}</bdi>
        </a>
      )}
      {email && (
        <a href={`mailto:${email}`} className={LINE}>
          <EnvelopeIcon className={ICON} aria-hidden="true" />
          <bdi className="min-w-0 break-all">{email}</bdi>
        </a>
      )}
      {address && mapUrl && (
        <a href={safeUrl(mapUrl)} target="_blank" rel="noopener noreferrer" className={LINE}>
          <MapPinIcon className={ICON} aria-hidden="true" />
          <span className="min-w-0 break-words">{address}</span>
        </a>
      )}
    </div>
  );
}
