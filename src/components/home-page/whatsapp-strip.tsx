import React from "react";
import WhatsAppChannelButton from "@/components/ui/whatsapp-channel-button";
import { useGlobalContext } from "@/context/GlobalContext";

export default function WhatsAppStrip({ text }: { text?: string }) {
  const { generalData } = useGlobalContext();
  // The site-wide number, as in the top bar. The homepage's own field is an integer column,
  // too small for a number with its country code, so its link could never open a chat.
  const whatsappNumber = generalData?.settings?.whatsapp_number?.replace(/\D/g, "");
  if (!whatsappNumber) return null;

  return (
    <section className="flex flex-col justify-between items-center px-6 md:px-12 py-4 gap-4 text-center lg:flex-row">
      <p className="text-sm sm:text-base font-bold text-gray-800 dark:text-gray-200">{text}</p>
      <WhatsAppChannelButton href={`https://wa.me/${whatsappNumber}`} className="min-h-[44px] w-full sm:w-auto" />
    </section>
  );
}
