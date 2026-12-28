import React from "react";
import clsx from "clsx";
import { CheckCircleIcon } from "@heroicons/react/24/solid";

export type PickerOption = { id: number; label: string; price: string | null };

/** A longer name takes a whole line, a shorter one half of it (a third from tablets up). */
const LONG_LABEL = 24;
const MAX_LONG = 5;
const MAX_SHORT = 14;

const isLong = (option: PickerOption) => option.label.length > LONG_LABEL;

/** Few enough to show all at once. More than this pushes the rest of the form off the screen. */
export function fitsAsButtons(options: PickerOption[]): boolean {
  const long = options.filter(isLong).length;
  return long <= MAX_LONG && options.length - long <= MAX_SHORT;
}

type Props = {
  label?: string;
  options: PickerOption[];
  value: number;
  onChange: (id: number) => void;
};

/** Every option with its price, one tap to choose. Radios, so the arrow keys work as usual. */
export default function OptionPicker({ label, options, value, onChange }: Props) {
  return (
    <fieldset className="min-w-0">
      <legend className="mb-2 font-semibold text-gray-800 dark:text-white">{label}</legend>
      <div className="grid fit-cols-2 gap-2 sm:fit-cols-3">
        {options.map((option) => {
          const selected = option.id === value;
          const long = isLong(option);
          return (
            <label
              key={option.id}
              className={clsx(
                "press relative flex min-h-[52px] cursor-pointer flex-col justify-center gap-0.5 rounded-xl border px-3 py-2 text-[0.9375rem] leading-snug text-app-black dark:text-white",
                "has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-app-red has-[:focus-visible]:ring-offset-2 dark:has-[:focus-visible]:ring-offset-background-dark",
                long && "col-span-full sm:flex-row sm:items-center sm:justify-between sm:gap-3 sm:pe-10",
                selected
                  ? "border-app-red shadow-[inset_0_0_0_1px] shadow-app-red"
                  : "border-gray-300 hover:border-app-red dark:border-gray-600 dark:hover:border-app-red"
              )}
            >
              <input
                type="radio"
                name="variation"
                value={option.id}
                checked={selected}
                onChange={() => onChange(option.id)}
                className="sr-only"
              />
              <span className="min-w-0 break-words font-semibold">
                <bdi>{option.label}</bdi>
              </span>
              {option.price && <bdi className={clsx("shrink-0 self-start font-bold text-app-red", long && "sm:self-auto")}>{option.price}</bdi>}
              {selected && (
                <CheckCircleIcon
                  aria-hidden="true"
                  className={clsx("absolute bottom-2 end-2 h-5 w-5 text-app-red", long && "sm:bottom-auto")}
                />
              )}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
