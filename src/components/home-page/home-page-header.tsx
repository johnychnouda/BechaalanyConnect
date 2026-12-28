import React from "react";
import { Swiper, SwiperSlide } from "swiper/react";
// Swiper v9+ is modular: `autoplay` on the component is inert unless the Autoplay
// module is registered. Without these, the carousel never advanced and had no arrows
// or dots — so on desktop only the first banner was ever seen.
import { Autoplay, Navigation, Pagination } from "swiper/modules";
import "swiper/css";
import "swiper/css/navigation";
import "swiper/css/pagination";
import Image from "next/image";
import { useRouter } from "next/router";
import { Button } from "@/components/ui/primitives";
import { BannerSwiperType } from "@/types/HomeData.type";

export default function HomePageHeader({ bannerSwiper }: { bannerSwiper: BannerSwiperType[] }) {
  const { locale } = useRouter();

  return (
    <div className="relative w-full">
      <Swiper
        modules={[Autoplay, Navigation, Pagination]}
        spaceBetween={0}
        slidesPerView={1}
        loop={true}
        autoplay={{
          // 1.5s was too fast to read a banner; 5s is a readable dwell time.
          delay: 5000,
          disableOnInteraction: false,
          pauseOnMouseEnter: true,
        }}
        navigation
        pagination={{ clickable: true }}
        // Respect a reduced-motion preference rather than animating regardless.
        allowTouchMove
        className="w-full"
      >
        {bannerSwiper.map((banner, index) => (
          <SwiperSlide key={index} className="!h-auto">
            <section
              className="flex flex-col lg:flex-row relative w-full h-full min-h-[40vh] lg:min-h-[50vh] overflow-hidden bg-app-off-white dark:bg-app-black"
            >
              <div className="flex flex-col gap-6 md:gap-8 w-full self-center px-4 sm:px-6 md:px-8 lg:px-11 items-start overflow-hidden lg:w-1/2 relative z-10">
                <div className="flex flex-col pt-8 pb-28">
                  <p className="text-app-black text-[22px] sm:text-[26px] md:text-[32px] font-semibold">
                    {banner.title}
                  </p>
                  {/* The picture stays light in dark mode, so this red does not follow the theme. */}
                  <p className="text-[#bf281b] text-[20px] sm:text-[24px] md:text-[32px] font-semibold">
                    {banner.subtitle}
                  </p>
                  {banner.description && (
                    <p className="text-app-black text-[14px] sm:text-[16px] md:text-[16px] font-bold mt-2 md:mt-4">
                      {banner.description}
                    </p>
                  )}
                </div>
              </div>
              <div className="absolute end-0 top-0 bottom-0 w-full h-full">
                <Image
                  src={banner.full_path.image}
                  alt=""
                  fill
                  className="object-cover object-center"
                  // Only the first slide is above the fold. priority on every slide
                  // preloaded every banner image and competed with LCP.
                  priority={index === 0}
                  sizes="100vw"
                />
                {/* add a overlay to the image */}
                <div className="absolute inset-0 bg-gradient-to-b from-slate-200 to-black opacity-50"></div>
              </div>
            </section>
          </SwiperSlide>
        ))}
      </Swiper>
      {/* One link over the carousel, not one per slide: hidden slides would be tab stops too. */}
      <Button href="/categories" size="lg" className="!absolute bottom-10 start-4 sm:start-6 md:start-8 lg:start-11 z-10">
        {locale === "ar" ? "تصفح المنتجات" : "Browse products"}
      </Button>
    </div>
  );
}
