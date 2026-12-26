import { useGlobalContext } from "@/context/GlobalContext";
import React from "react";

export default function Footer() {
  const { generalData } = useGlobalContext();
  return (
    <footer className="bg-app-red flex items-center justify-center text-app-white font-bold text-[clamp(10px,2vw,16px)] py-[clamp(0.5rem,1vw,0.75rem)] px-[clamp(0.5rem,2vw,1rem)] whitespace-nowrap w-full mx-auto">
      {/* A space keeps the bar's height until the text arrives. */}
      {generalData?.settings.footer_copyright || "\u00a0"}
    </footer>
  );
}
