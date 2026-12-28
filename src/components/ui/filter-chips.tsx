import React from "react";
import clsx from "clsx";

export type FilterChip<Key extends string> = { key: Key; label?: string; /** A status colour, as a class. */ dot?: string };

type Props<Key extends string> = {
  options: FilterChip<Key>[];
  value: Key;
  onChange: (key: Key) => void;
  /** Names the group for a screen reader. */
  label: string;
};

/** Filters above a list. They wrap, so a phone shows every choice without sideways scrolling. */
export default function FilterChips<Key extends string>({ options, value, onChange, label }: Props<Key>) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      {options.map((option) => {
        const isActive = value === option.key;
        return (
          <button
            key={option.key}
            type="button"
            aria-pressed={isActive}
            onClick={() => onChange(option.key)}
            className={clsx(
              "press flex min-h-[44px] items-center gap-2 rounded-full border px-4 text-sm font-semibold",
              isActive
                ? "border-app-black bg-app-black text-white dark:border-white dark:bg-white dark:text-app-black"
                : "border-gray-400 text-app-black hover:bg-black/5 dark:border-gray-500 dark:text-white dark:hover:bg-white/10"
            )}
          >
            {option.dot && <span aria-hidden="true" className={clsx("h-2.5 w-2.5 rounded-full", option.dot)} />}
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
