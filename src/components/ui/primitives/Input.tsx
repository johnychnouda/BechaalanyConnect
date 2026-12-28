import clsx from "clsx";
import React, { InputHTMLAttributes, TextareaHTMLAttributes, forwardRef } from "react";

/**
 * The shared text-input primitive. Before this there were 39 hand-styled
 * `<input>`s (plus 1 `<textarea>`) across 7 react-hook-form files, each
 * re-declaring `border border-[#E73828] rounded-full px-4 py-2 ... focus:ring-2
 * focus:ring-[#E73828]` and none of them wired to `aria-invalid`.
 *
 * Plain forwardRef so `{...register('field', rules)}` from react-hook-form
 * spreads onto it exactly like a native `<input>` — no behavior change for
 * existing form logic, only the markup/classes move here. Pair with
 * `FormField` for the label/hint/error chrome.
 */

type InputProps = InputHTMLAttributes<HTMLInputElement> & {
  invalid?: boolean;
};

/**
 * A field's border and focus ring: grey (red means something is wrong), and a thicker red one
 * when it is. Every field uses it, also the ones that are not an `Input`.
 */
export const fieldTone = (invalid?: boolean) =>
  invalid
    ? "border-red-600 shadow-[inset_0_0_0_1px] shadow-red-600 dark:border-red-400 dark:shadow-red-400 focus:ring-red-600 focus-within:ring-red-600"
    : "border-gray-500 dark:border-gray-400 focus:ring-gray-700 focus-within:ring-gray-700 dark:focus:ring-gray-200 dark:focus-within:ring-gray-200";

const fieldClasses =
  "w-full border rounded-full px-4 py-2 min-h-[44px] text-base bg-transparent text-app-black dark:text-white placeholder:text-gray-500 dark:placeholder:text-gray-400 focus:outline-none focus:ring-2 transition-colors disabled:opacity-50 disabled:cursor-not-allowed";

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { className, invalid, ...props },
  ref
) {
  return (
    <input
      ref={ref}
      aria-invalid={invalid || undefined}
      className={clsx(
        fieldClasses,
        fieldTone(invalid),
        className
      )}
      {...props}
    />
  );
});

type TextareaProps = TextareaHTMLAttributes<HTMLTextAreaElement> & {
  invalid?: boolean;
};

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea(
  { className, invalid, ...props },
  ref
) {
  return (
    <textarea
      ref={ref}
      aria-invalid={invalid || undefined}
      className={clsx(
        fieldClasses.replace("rounded-full", "rounded-2xl"),
        fieldTone(invalid),
        className
      )}
      {...props}
    />
  );
});

export default Input;
