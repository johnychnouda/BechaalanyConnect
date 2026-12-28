import React from "react";
import clsx from "clsx";

/** The one style of a page's main title, the same as on the category pages. */
export default function PageTitle({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <h1 className={clsx("break-words text-[min(1.625rem,10vw)] font-bold leading-tight text-app-black dark:text-white sm:text-[2rem]", className)}>
      {children}
    </h1>
  );
}
