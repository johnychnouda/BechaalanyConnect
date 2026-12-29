import React from "react";
import clsx from "clsx";
import Link from "next/link";
import {
  AcademicCapIcon,
  BriefcaseIcon,
  ChatBubbleLeftRightIcon,
  CpuChipIcon,
  CreditCardIcon,
  DevicePhoneMobileIcon,
  DocumentTextIcon,
  EnvelopeIcon,
  FaceSmileIcon,
  FilmIcon,
  HeartIcon,
  LockClosedIcon,
  MusicalNoteIcon,
  PaintBrushIcon,
  PuzzlePieceIcon,
  ShareIcon,
  ShieldCheckIcon,
  SignalIcon,
  Squares2X2Icon,
} from "@heroicons/react/24/outline";
import { calmTitle } from "@/utils/calm-title";

/**
 * An icon per category, found by a word in its slug (the same in both languages). Icons and
 * not the category pictures, because many of those are only the store's logo.
 */
const ICONS: [RegExp, typeof Squares2X2Icon][] = [
  [/bundle/i, SignalIcon],
  [/telecom/i, DevicePhoneMobileIcon],
  [/gaming|game/i, PuzzlePieceIcon],
  [/movie/i, FilmIcon],
  [/music/i, MusicalNoteIcon],
  [/card/i, CreditCardIcon],
  [/live|chat/i, ChatBubbleLeftRightIcon],
  [/design/i, PaintBrushIcon],
  [/\bai\b/i, CpuChipIcon],
  [/learn/i, AcademicCapIcon],
  [/career|resume/i, DocumentTextIcon],
  [/business/i, BriefcaseIcon],
  [/virus/i, ShieldCheckIcon],
  [/vpn/i, LockClosedIcon],
  [/social|instagram|tiktok/i, ShareIcon],
  [/gmail/i, EnvelopeIcon],
  [/dating/i, HeartIcon],
  [/wellness/i, FaceSmileIcon],
];

const iconFor = (slug: string) => ICONS.find(([word]) => word.test(slug))?.[1] ?? Squares2X2Icon;

type Props = {
  categories: { id: number; slug: string; title: string }[];
  /** Columns on wider screens; phones always get two. */
  className?: string;
};

export default function CategoryTiles({ categories, className = "sm:fit-cols-4 xl:fit-cols-8" }: Props) {
  return (
    <ul className={clsx("grid fit-cols-2 gap-3", className)}>
      {categories.map((category) => {
        const Icon = iconFor(category.slug);
        return (
          <li key={category.id}>
            <Link
              href={`/categories/${category.slug}`}
              className="press flex h-full flex-wrap content-center items-center gap-x-[12px] gap-y-1 rounded-xl border border-gray-300 p-[12px] text-app-black hover:border-app-red dark:border-gray-600 dark:text-white dark:hover:border-app-red sm:flex-col sm:flex-nowrap sm:content-normal sm:gap-2 sm:px-2 sm:py-5 sm:text-center lg:justify-center"
            >
              <Icon className="h-7 w-7 shrink-0 text-gray-700 dark:text-gray-200 sm:h-8 sm:w-8" aria-hidden="true" />
              {/* No min-w-0: a name whose longest word does not fit beside the icon moves under it. */}
              <span className="max-w-full flex-[1_1_4.5rem] break-words text-sm font-semibold leading-snug sm:w-full sm:flex-none">
                <bdi>{calmTitle(category.title)}</bdi>
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
