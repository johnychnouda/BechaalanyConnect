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
};

/** One link: the picture, the name and the price all open the same page. */
export default function Card({
  title,
  image,
  href,
  className,
  imageClassName,
  titleClassName,
  price,
  count
}: CardProps) {
  const { locale } = useRouter();
  return (
    <Link href={href} className="press group [--press-scale:0.98] flex min-w-0 flex-col items-center rounded-lg">
      <div
        className={clsx(
          "relative w-full aspect-[16/10] bg-slate-200 dark:bg-gray-700 rounded-lg overflow-hidden shadow-md group-hover:border-red-500 border transition-all duration-300 ease-in-out",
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
      <div className="w-full mt-2 px-1 pb-1 flex flex-col gap-0.5 text-start">
        <h3 className={clsx("font-bold text-gray-800 dark:text-white break-words text-[clamp(0.875rem,3.4vw,1rem)] leading-snug", titleClassName)}>
          <bdi>{title}</bdi>
        </h3>
        {Boolean(count) && (
          <span className="text-sm text-gray-600 dark:text-gray-300">{productCount(Number(count), locale === 'ar')}</span>
        )}
        {price && <FromPrice product={price} className="text-sm text-gray-600 dark:text-gray-300" />}
      </div>
    </Link>
  );
}
