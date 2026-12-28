import { useEffect, useRef, useState, type FocusEvent, type PointerEvent } from "react";
import type { BannerSwiperType } from "@/types/HomeData.type";

const IMAGE_MS = 6000;
/** A video plays to its end, but never holds the banner longer than this. */
const VIDEO_MAX_MS = 20000;
const SWIPE_PX = 40;

export type HeroSlide = { id: number; image: string | null; video: string | null };

type Position = { id: number | null; leaving: number | null; step: 1 | -1 };

/** Visitors who asked for less motion or less data start with everything still. */
const prefersStill = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
  Boolean((navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData);

/** Which background shows, when it moves on, and what the visitor asked for. */
export function useHeroSlides(banners: BannerSwiperType[], isArabic: boolean) {
  const [failed, setFailed] = useState<string[]>([]);
  const [position, setPosition] = useState<Position>({ id: null, leaving: null, step: 1 });
  /** Null until the browser says whether this visitor wants motion. */
  const [playing, setPlaying] = useState<boolean | null>(null);
  /** Stays false for a "less motion" visitor until they press play: the image shows instead. */
  const [videoAllowed, setVideoAllowed] = useState(false);
  const [ended, setEnded] = useState(false);
  const [typing, setTyping] = useState(false);
  const [hidden, setHidden] = useState(false);
  const touch = useRef<{ x: number; y: number } | null>(null);

  const usable = (url?: string | null) => (url && !failed.includes(url) ? url : null);
  const slides: HeroSlide[] = banners
    .map(({ id, full_path }) => ({ id, image: usable(full_path?.image), video: usable(full_path?.video) }))
    .filter((slide) => slide.image || slide.video);

  const index = Math.max(0, slides.findIndex((slide) => slide.id === position.id));
  const active: HeroSlide | undefined = slides[index];
  const count = slides.length;
  const showsVideo = Boolean(active?.video && (videoAllowed || !active.image));

  useEffect(() => {
    const still = prefersStill();
    setPlaying(!still);
    setVideoAllowed(!still);
    const onVisibility = () => setHidden(document.hidden);
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  const show = (target: number, step: 1 | -1) => {
    const next = slides[(target + count) % count];
    if (!active || next.id === active.id) return;
    setEnded(false);
    setPosition({ id: next.id, leaving: active.id, step });
  };

  // The timer calls the newest version, so it does not restart on every render.
  const advance = useRef(() => {});
  advance.current = () => show(index + 1, 1);

  const activeId = active?.id;
  useEffect(() => {
    if (!playing || typing || hidden || count < 2) return;
    const wait = ended ? 0 : showsVideo ? VIDEO_MAX_MS : IMAGE_MS;
    const timer = setTimeout(() => advance.current(), wait);
    return () => clearTimeout(timer);
  }, [playing, typing, hidden, count, ended, showsVideo, activeId]);

  const isTextField = (target: EventTarget) => target instanceof HTMLInputElement;

  return {
    slides,
    index,
    active,
    leaving: position.leaving,
    /** Where the next slide comes from. Arabic reads the other way, so it slides the other way. */
    from: `${position.step * (isArabic ? -100 : 100)}%`,
    started: position.id !== null,
    ready: playing !== null,
    playing: Boolean(playing),
    videoPlaying: Boolean(playing) && !hidden,
    videoAllowed,
    /** Something moves by itself, so the visitor must be able to stop it. */
    canPause: count > 1 || Boolean(active?.video),
    goTo: (target: number) => show(target, target < index ? -1 : 1),
    toggle: () => {
      if (!playing) setVideoAllowed(true);
      setPlaying(!playing);
    },
    onFail: (url: string) => setFailed((urls) => (urls.includes(url) ? urls : [...urls, url])),
    onVideoEnd: () => setEnded(true),
    /** The phone refused to start it (low power mode). With other slides the banner still moves on. */
    onVideoBlocked: () => {
      if (count < 2) setPlaying(false);
    },
    sectionProps: {
      onFocus: (event: FocusEvent) => isTextField(event.target) && setTyping(true),
      onBlur: (event: FocusEvent) => isTextField(event.target) && setTyping(false),
      onPointerDown: (event: PointerEvent) => {
        // In a text field a sideways drag moves the cursor. A mouse has the dots.
        const swipes = count > 1 && event.isPrimary && event.pointerType !== "mouse" && !isTextField(event.target);
        touch.current = swipes ? { x: event.clientX, y: event.clientY } : null;
      },
      onPointerCancel: () => {
        touch.current = null;
      },
      onPointerUp: (event: PointerEvent) => {
        const start = touch.current;
        touch.current = null;
        if (!start) return;
        const dx = event.clientX - start.x;
        if (Math.abs(dx) < SWIPE_PX || Math.abs(dx) < Math.abs(event.clientY - start.y)) return;
        const step = dx < 0 !== isArabic ? 1 : -1;
        show(index + step, step);
      },
    },
  };
}

export type HeroSlides = ReturnType<typeof useHeroSlides>;
