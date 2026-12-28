import React from "react";
import Link from "next/link";
import { useRouter } from "next/router";

type Props = { title?: string; href?: string; size?: "sm" | "lg" };

export default function SectionHeading({ title, href, size = "lg" }: Props) {
  const { locale } = useRouter();
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4">
      <h2
        className={`min-w-0 break-words font-bold text-app-black dark:text-white ${
          size === "lg" ? "text-[1.375rem] sm:text-[1.875rem]" : "text-lg sm:text-[1.375rem]"
        }`}
      >
        <bdi>{title}</bdi>
      </h2>
      {href && (
        <Link
          href={href}
          className="inline-flex min-h-[44px] shrink-0 items-center font-semibold text-app-red underline underline-offset-4"
        >
          {locale === "ar" ? "عرض الكل" : "View all"}
          {title && <span className="sr-only">: {title}</span>}
        </Link>
      )}
    </div>
  );
}
