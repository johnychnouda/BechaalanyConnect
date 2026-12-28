import React, { FormEvent, useState } from "react";
import { useRouter } from "next/router";
import clsx from "clsx";
import { MagnifyingGlassIcon } from "@heroicons/react/24/outline";

/** Searches every product in the store and opens the results page. */
export default function ProductSearch({ className }: { className?: string }) {
  const router = useRouter();
  const isArabic = router.locale === "ar";
  const [term, setTerm] = useState("");

  const search = (e: FormEvent) => {
    e.preventDefault();
    const name = term.trim();
    if (name) router.push(`/search?name=${encodeURIComponent(name)}`);
  };

  return (
    <form role="search" onSubmit={search} className={clsx("flex max-w-xl rounded-xl bg-white p-1.5", className)}>
      <input
        type="search"
        enterKeyHint="search"
        value={term}
        onChange={(e) => setTerm(e.target.value)}
        aria-label={isArabic ? "ابحث عن منتج" : "Search for a product"}
        placeholder={isArabic ? "ببجي، ألفا، Netflix..." : "PUBG, Alfa, Netflix..."}
        className="min-h-[44px] min-w-0 flex-1 rounded-lg bg-white px-3 text-base text-app-black placeholder:text-gray-500"
      />
      <button
        type="submit"
        className="press inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-2 rounded-lg bg-app-black px-3 font-semibold text-white hover:bg-gray-700 sm:px-5"
      >
        <MagnifyingGlassIcon className="h-5 w-5" aria-hidden="true" />
        <span className="sr-only sm:not-sr-only">{isArabic ? "بحث" : "Search"}</span>
      </button>
    </form>
  );
}
