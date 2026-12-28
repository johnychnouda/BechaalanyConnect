import { Url } from "next/dist/shared/lib/router/router";
import React from "react";
import Link from "next/link";
import clsx from "clsx";
import { useRouter } from "next/router";
import ImageWithFallback from "./image-with-fallback";
import { formatAmount } from '@/utils/money';

type CardProps = {
  id: string;
  title: string;
  image?: string | null;
  type: 'category' | 'product';
  href: Url;
  className?: string;
  imageClassName?: string;
  titleClassName?: string;
  price?: number;
};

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
    <div className="flex flex-col items-center">
      <Link
        href={href}
        className={clsx(
          "block rounded-lg overflow-hidden shadow-md hover:shadow-md hover:border-red-500 border transition-all duration-300 ease-in-out group relative w-full",
          className
        )}
      >
        <div className={clsx("relative w-full aspect-[4/3]", className)}>
          <ImageWithFallback
            src={image}
            alt=""
            fill
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
            className={clsx("object-cover rounded-lg transition-transform duration-300 ease-in-out group-hover:scale-105", imageClassName)}
            loading="lazy"
            quality={85}
          />
          {/* View All Overlay */}
          <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-90 transition-opacity duration-300 ease-in-out">
            <div className="absolute inset-0 bg-black bg-opacity-20"></div>
            <span className="relative text-app-red text-lg font-bold underline z-10">
              {locale === 'ar'
                ? (type === 'product' ? 'اشترِ الآن' : 'عرض الكل')
                : (type === 'product' ? 'Buy Now' : 'View All')}
            </span>
          </div>
        </div>
      </Link>
      {/* Title and Price Container */}
      <div className={clsx("w-full mt-2 px-2 flex items-center gap-2", type === 'product' ? "justify-between" : "justify-center")}>
        <h3 className={clsx("font-bold text-gray-800 dark:text-white flex-shrink min-w-0 text-[clamp(10px,3vw,16px)]", titleClassName)}>
          <bdi>{title}</bdi>
        </h3>
        {type === 'product' && (
          <span className="font-bold text-app-red flex-shrink-0 text-[clamp(10px,3vw,16px)] ms-1">
            {
              price &&
              `$ ${formatAmount(price)}`
            }
          </span>
        )}
      </div>
    </div>
  );
} 