import React from 'react';
import Link from 'next/link';
import clsx from 'clsx';

export type BreadcrumbItem = {
  label: string;
  href?: string;
};

type Props = {
  items: BreadcrumbItem[];
  className?: string;
};

export default function Breadcrumb({ items: all, className }: Props) {
  // A page whose data failed to load has no names for its own levels.
  const items = all.filter((item) => item.label);
  return (
    <nav aria-label="Breadcrumb" className={clsx("w-full overflow-x-auto mb-2.5", className)}>
      <ol className="flex flex-wrap items-center gap-x-1 gap-y-1 py-1.5 text-[clamp(0.75rem,3vw,0.9375rem)] text-gray-600 dark:text-gray-400">
        {items.map((item, index) => {
          const isLast = index === items.length - 1;
          return (
            <li key={index} className="flex min-w-0 max-w-full items-center gap-x-1">
              {index > 0 && <span className="mx-1 text-[clamp(10px,2.5vw,13px)]" aria-hidden="true">/</span>}
              {item.href && !isLast ? (
                <Link href={item.href} dir="auto" className="py-3 -my-1.5 hover:text-app-red transition-colors whitespace-nowrap overflow-hidden text-ellipsis max-w-[7.5rem] sm:max-w-none">
                  <bdi>{item.label}</bdi>
                </Link>
              ) : isLast ? (
                <span dir="auto" className="min-w-0 text-app-red font-bold whitespace-nowrap overflow-hidden text-ellipsis" aria-current="page"><bdi>{item.label}</bdi></span>
              ) : (
                <span dir="auto" className="whitespace-nowrap overflow-hidden text-ellipsis max-w-[7.5rem] sm:max-w-none"><bdi>{item.label}</bdi></span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
