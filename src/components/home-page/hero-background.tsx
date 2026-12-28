import React, { useEffect, useRef, useState, type CSSProperties } from "react";
import Image from "next/image";
import clsx from "clsx";
import { PauseIcon, PlayIcon } from "@heroicons/react/24/solid";
import type { HeroSlides } from "@/hooks/use-hero-slides";
import { hasSmallCopies } from "@/utils/image-loader";
import styles from "./hero-background.module.css";

type VideoProps = {
  src: string;
  playing: boolean;
  loop: boolean;
  onReady: () => void;
  onEnd: () => void;
  onBlocked: () => void;
  onFail: () => void;
};

function SlideVideo({ src, playing, loop, onReady, onEnd, onBlocked, onFail }: VideoProps) {
  const ref = useRef<HTMLVideoElement>(null);
  const blocked = useRef(onBlocked);
  blocked.current = onBlocked;

  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    if (!playing) {
      video.pause();
      return;
    }
    // React does not write the `muted` attribute, and phones only start a video that is muted.
    video.muted = true;
    video.play().catch((error: DOMException) => {
      if (error.name === "NotAllowedError") blocked.current();
    });
  }, [playing]);

  return (
    <video
      ref={ref}
      src={src}
      muted
      playsInline
      loop={loop}
      preload={playing ? "auto" : "metadata"}
      disablePictureInPicture
      tabIndex={-1}
      onLoadedData={onReady}
      onEnded={onEnd}
      onError={onFail}
      className="absolute inset-0 h-full w-full object-cover"
    />
  );
}

/** The images and videos behind the banner, under a dark layer that keeps the white text readable. */
export function HeroBackground({ hero }: { hero: HeroSlides }) {
  const { slides, active, index, leaving } = hero;
  const [loaded, setLoaded] = useState(false);
  /** Pictures whose small copy did not load: the original is tried before giving the slide up. */
  const [originals, setOriginals] = useState<string[]>([]);
  if (!active) return null;

  // Pictures and videos are heavy on a phone, so only the slides about to be seen are fetched.
  const next = slides[(index + 1) % slides.length];

  return (
    <div aria-hidden="true" className="absolute inset-0 -z-10 overflow-hidden">
      {slides.map((slide, i) => {
        const isActive = slide.id === active.id;
        const isLeaving = !isActive && slide.id === leaving;
        const isWaiting = !isActive && !isLeaving;
        if (isWaiting && !(loaded && slide.id === next.id)) return null;
        const withVideo = slide.video && hero.ready && !isWaiting && (hero.videoAllowed || !slide.image);

        return (
          <div
            key={slide.id}
            style={{ "--from": hero.from } as CSSProperties}
            className={clsx(
              "absolute inset-0",
              isWaiting && "invisible",
              hero.started && isActive && styles.enter,
              isLeaving && styles.leave
            )}
          >
            {slide.image && (
              <Image
                src={slide.image}
                alt=""
                fill
                // The banner is tall on phones and wide pictures are cropped to fill it, so they are drawn wider than the screen.
                sizes="(max-width: 1023px) 200vw, 100vw"
                unoptimized={!hasSmallCopies(slide.image) || originals.includes(slide.image)}
                priority={i === 0}
                loading={i === 0 ? undefined : "eager"}
                draggable={false}
                className="object-cover"
                onLoad={() => setLoaded(true)}
                onError={() => {
                  const { image } = slide;
                  if (!image) return;
                  if (hasSmallCopies(image) && !originals.includes(image)) setOriginals((urls) => [...urls, image]);
                  else hero.onFail(image);
                }}
              />
            )}
            {withVideo && slide.video && (
              <SlideVideo
                src={slide.video}
                playing={isActive && hero.videoPlaying}
                loop={slides.length === 1}
                onReady={() => setLoaded(true)}
                onEnd={hero.onVideoEnd}
                onBlocked={hero.onVideoBlocked}
                onFail={() => slide.video && hero.onFail(slide.video)}
              />
            )}
          </div>
        );
      })}
      {/* 60% black keeps white text above 4.5:1 even on a white picture. On wide screens it
          stays that dark for the whole text column (60%) and fades only after it. */}
      <div className="absolute inset-0 bg-black/60 lg:bg-transparent lg:bg-gradient-to-r lg:from-black/60 lg:from-60% lg:to-black/25 lg:rtl:bg-gradient-to-l" />
    </div>
  );
}

/** Dots for two or more slides, and a pause button whenever something moves by itself. */
export function HeroControls({ hero, isArabic }: { hero: HeroSlides; isArabic: boolean }) {
  const { slides, index } = hero;
  if (!hero.canPause) return null;

  const pauseLabel = isArabic ? "إيقاف حركة الخلفية" : "Pause the background";
  const playLabel = isArabic ? "تشغيل حركة الخلفية" : "Play the background";

  return (
    <div role="group" aria-label={isArabic ? "خلفية البانر" : "Banner background"} className="-ms-3 mt-3 flex flex-wrap items-center">
      <button
        type="button"
        onClick={hero.toggle}
        aria-label={hero.playing ? pauseLabel : playLabel}
        className="press inline-flex h-11 w-11 items-center justify-center rounded-lg hover:bg-white/15 focus-visible:outline-white"
      >
        {hero.playing ? <PauseIcon className="h-5 w-5" aria-hidden="true" /> : <PlayIcon className="h-5 w-5" aria-hidden="true" />}
      </button>
      {slides.length > 1 &&
        slides.map((slide, i) => (
          <button
            key={slide.id}
            type="button"
            onClick={() => hero.goTo(i)}
            aria-label={isArabic ? `الخلفية ${i + 1} من ${slides.length}` : `Background ${i + 1} of ${slides.length}`}
            aria-current={i === index ? "true" : undefined}
            className="group inline-flex h-11 min-w-[32px] items-center justify-center rounded-lg focus-visible:outline-white"
          >
            <span
              className={clsx(
                "h-2 rounded-full transition-[width,background-color] duration-300",
                i === index ? "w-6 bg-white" : "w-2 bg-white/60 group-hover:bg-white"
              )}
            />
          </button>
        ))}
    </div>
  );
}
