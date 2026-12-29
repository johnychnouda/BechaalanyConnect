import { Url } from "next/dist/shared/lib/router/router";
import React from "react";
import Link from "next/link";
import clsx from "clsx";
import { useRouter } from "next/router";
import ImageWithFallback from "./image-with-fallback";
import { productCount } from "@/utils/product-count";
import FromPrice, { FromPriceFields } from "./from-price";

type CardProps = {
  id: string;
  title: string;
  image?: string | null;
  href: Url;
  className?: string;
  imageClassName?: string;
  titleClassName?: string;
  /** Product cards: the listing's price fields. */
  price?: FromPriceFields;
  /** Group cards: how many products are inside. Absent on an older API. */
  count?: number;
  /** From `lg`: a box with the picture beside the name, and a button. */
  boxed?: boolean;
};

/** Looks like a button; the whole card is the link. Under the price on a narrow card, at the end of a wide one. */
function BuyLabel({ className }: { className?: string }) {
  const { locale } = useRouter();
  return (
    <span
      className={clsx(
        "hidden min-h-[40px] shrink-0 items-center rounded-full border border-app-red px-5 text-sm font-semibold text-app-red transition-colors group-hover:bg-app-red group-hover:text-white lg:inline-flex",
        className
      )}
    >
      {locale === 'ar' ? 'اشترِ الآن' : 'Buy now'}
    </span>
  );
}

/** One link: the picture, the name and the price all open the same page. */
export default function Card({
  title,
  image,
  href,
  className,
  imageClassName,
  titleClassName,
  price,
  count,
  boxed
}: CardProps) {
  const { locale } = useRouter();
  return (
    <Link href={href} className={clsx(
        "press group [--press-scale:0.98] flex min-w-0 flex-col items-center rounded-lg",
        boxed && "lg:flex-row lg:flex-wrap lg:gap-x-5 lg:gap-y-3 lg:rounded-2xl lg:border lg:border-gray-200 lg:bg-white lg:p-4 lg:shadow-sm lg:hover:border-app-red lg:hover:shadow-md lg:dark:border-gray-600 lg:dark:bg-background-dark lg:dark:hover:border-app-red xl:gap-x-6"
      )}
    >
      <div
        className={clsx(
          "relative w-full aspect-[16/10] bg-slate-200 dark:bg-gray-700 rounded-lg overflow-hidden shadow-md group-hover:border-red-500 border transition-all duration-300 ease-in-out",
          boxed && "lg:w-2/5 lg:max-w-[280px] lg:shrink-0 lg:rounded-xl lg:border-0 lg:shadow-none",
          className
        )}
      >
        <ImageWithFallback
          src={image}
          alt=""
          fill
          // `auto` is the drawn width: a short row makes wide cards. The rest is for browsers without it.
          sizes="auto, (max-width: 768px) 50vw, 33vw"
          className={clsx("object-cover rounded-lg transition-transform duration-300 ease-in-out group-hover:scale-105", imageClassName)}
          loading="lazy"
        />
      </div>
      <div className={clsx("w-full mt-2 px-1 pb-1 flex flex-col gap-0.5 text-start", boxed && "lg:mt-0 lg:w-auto lg:min-w-0 lg:flex-[1_1_9rem] lg:gap-1.5 lg:p-0")}>
        <h3 className={clsx("font-bold text-gray-800 dark:text-white break-words text-[clamp(0.875rem,3.4vw,1rem)] leading-snug", boxed && "xl:text-xl", titleClassName)}>
          <bdi>{title}</bdi>
        </h3>
        {Boolean(count) && (
          <span className="text-sm text-gray-600 dark:text-gray-300">{productCount(Number(count), locale === 'ar')}</span>
        )}
        {price && <FromPrice product={price} className={clsx("text-sm text-gray-600 dark:text-gray-300", boxed && "lg:text-base")} />}
        {boxed && <BuyLabel className="mt-1.5 self-start xl:!hidden" />}
      </div>
      {boxed && <BuyLabel className="me-2 max-xl:!hidden" />}
    </Link>
  );
}
