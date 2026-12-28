import { Url } from "next/dist/shared/lib/router/router";
import React from "react";
import Link from "next/link";
import clsx from "clsx";
import { useRouter } from "next/router";
import ImageWithFallback from "./image-with-fallback";
import FromPrice, { FromPriceFields } from "./from-price";

type CardProps = {
  id: string;
  title: string;
  image?: string | null;
  type: 'category' | 'product';
  href: Url;
  className?: string;
  imageClassName?: string;
  titleClassName?: string;
  /** Product cards: the listing's price fields. */
  price?: FromPriceFields;
};

/** One link: the picture, the name and the price all open the same page. */
export default function Card({
  title,
  image,
  type,
  href,
  className,
  imageClassName,
  titleClassName,
  price
}: CardProps) {
  const { locale } = useRouter();
  return (
    <Link href={href} className="group flex flex-col items-center rounded-lg">
      <div
        className={clsx(
          "relative w-full aspect-[4/3] rounded-lg overflow-hidden shadow-md group-hover:border-red-500 border transition-all duration-300 ease-in-out",
          className
        )}
      >
        <ImageWithFallback
          src={image}
          alt=""
          fill
          sizes="(max-width: 768px) 50vw, (max-width: 1200px) 33vw, 25vw"
          className={clsx("object-cover rounded-lg transition-transform duration-300 ease-in-out group-hover:scale-105", imageClassName)}
          loading="lazy"
          quality={85}
        />
        {/* A hover hint for the mouse; the name below is what the link is called. */}
        <div aria-hidden="true" className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-90 transition-opacity duration-300 ease-in-out">
          <div className="absolute inset-0 bg-black bg-opacity-20"></div>
          <span className="relative text-app-red text-lg font-bold underline z-10">
            {locale === 'ar'
              ? (type === 'product' ? 'اشترِ الآن' : 'عرض الكل')
              : (type === 'product' ? 'Buy Now' : 'View All')}
          </span>
        </div>
      </div>
      <div className={clsx("w-full mt-2 px-2 pb-1 flex flex-col gap-0.5", type === 'product' ? "text-start" : "text-center")}>
        <h3 className={clsx("font-bold text-gray-800 dark:text-white break-words text-[clamp(14px,3.4vw,16px)] leading-snug", titleClassName)}>
          <bdi>{title}</bdi>
        </h3>
        {price && <FromPrice product={price} className="text-sm text-gray-600 dark:text-gray-300" />}
      </div>
    </Link>
  );
}
