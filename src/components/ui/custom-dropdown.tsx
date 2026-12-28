import React, { useEffect, useId, useRef, useState } from "react";
import clsx from "clsx";

export interface DropdownOption {
  value: string;
  label: string;
}

interface CustomDropdownProps {
  /** Always visible above the control: the placeholder disappears once a value is chosen. */
  label: string;
  options: DropdownOption[];
  value: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
  placeholder?: string;
  error?: string;
  /** `box` matches the contact form, whose fields are not pills. */
  shape?: "pill" | "box";
  className?: string;
}

/**
 * The one "choose from a list" control: sign-up, account settings and the contact form.
 *
 * Focus stays on the button and `aria-activedescendant` points at the highlighted option, so
 * arrows, Home, End, Enter, Escape and typing a first letter all work as in a native select.
 * Forwards its ref to the button, so react-hook-form can focus it when it is left empty.
 */
const CustomDropdown = React.forwardRef<HTMLButtonElement, CustomDropdownProps>(function CustomDropdown(
  { label, options, value, onChange, onBlur, placeholder, error, shape = "pill", className },
  ref
) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const typed = useRef({ text: "", at: 0 });
  const id = useId();
  const selectedIndex = options.findIndex(option => option.value === value);
  const optionId = (index: number) => `${id}-option-${index}`;

  useEffect(() => {
    if (!open) return;
    const closeOutside = (event: PointerEvent) => {
      if (!wrapperRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", closeOutside);
    return () => document.removeEventListener("pointerdown", closeOutside);
  }, [open]);

  useEffect(() => {
    if (open && active >= 0) listRef.current?.children[active]?.scrollIntoView({ block: "nearest" });
  }, [open, active]);

  const show = (index = Math.max(selectedIndex, 0)) => {
    setActive(options.length ? index : -1);
    setOpen(true);
  };

  const choose = (index: number) => {
    const option = options[index];
    if (option) onChange(option.value);
    setOpen(false);
  };

  const jumpToTyped = (key: string) => {
    const now = Date.now();
    typed.current = { text: (now - typed.current.at < 700 ? typed.current.text : "") + key.toLowerCase(), at: now };
    const found = options.findIndex(option => option.label.toLowerCase().startsWith(typed.current.text));
    if (found >= 0) show(found);
  };

  const onKeyDown = (event: React.KeyboardEvent) => {
    const last = options.length - 1;
    const { key } = event;

    if (key === "Tab") return setOpen(false);
    if (key === "Escape") {
      if (!open) return;
      event.preventDefault();
      event.stopPropagation();
      return setOpen(false);
    }
    if (key === "ArrowDown" || key === "ArrowUp") {
      event.preventDefault();
      if (!open) return show();
      return setActive(index => (key === "ArrowDown" ? Math.min(index + 1, last) : Math.max(index - 1, 0)));
    }
    if (key === "Home" || key === "End") {
      event.preventDefault();
      return show(key === "Home" ? 0 : last);
    }
    if (key === "Enter" || key === " ") {
      event.preventDefault();
      return open ? choose(active) : show();
    }
    if (key.length === 1 && !event.metaKey && !event.ctrlKey && !event.altKey) jumpToTyped(key);
  };

  const box = shape === "box";

  return (
    <div className={clsx("flex w-full flex-col gap-1.5", className)}>
      <span id={`${id}-label`} className="text-start text-sm font-semibold text-app-black dark:text-white">
        {label}
      </span>
      <div className="relative" ref={wrapperRef}>
        <button
          ref={ref}
          type="button"
          role="combobox"
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-controls={`${id}-list`}
          aria-activedescendant={open && active >= 0 ? optionId(active) : undefined}
          aria-labelledby={`${id}-label ${id}-value`}
          aria-invalid={Boolean(error) || undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          onClick={() => (open ? setOpen(false) : show())}
          onKeyDown={onKeyDown}
          onBlur={onBlur}
          className={clsx(
            "flex min-h-[44px] w-full items-center justify-between gap-2 border px-4 py-2 text-start text-base text-app-black dark:text-white focus:outline-none focus:ring-2 focus:ring-app-red",
            box ? "rounded-lg bg-white dark:bg-[#181818] py-3" : "rounded-full bg-transparent",
            error ? "border-red-500 dark:border-red-400" : box ? "border-gray-300 dark:border-gray-600" : "border-app-red"
          )}
        >
          <span id={`${id}-value`} className={clsx("min-w-0 truncate", selectedIndex < 0 && "text-gray-600 dark:text-gray-400")}>
            {selectedIndex >= 0 ? options[selectedIndex].label : placeholder}
          </span>
          <svg
            aria-hidden="true"
            className={clsx("h-5 w-5 shrink-0 text-app-red transition-transform", open && "rotate-180")}
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </button>
        <ul
          ref={listRef}
          id={`${id}-list`}
          role="listbox"
          aria-labelledby={`${id}-label`}
          hidden={!open}
          className="absolute inset-x-0 z-20 mt-2 max-h-60 overflow-auto rounded-[12px] border border-app-red bg-white dark:bg-background-dark"
        >
          {options.map((option, index) => (
            <li
              key={option.value}
              id={optionId(index)}
              role="option"
              aria-selected={index === selectedIndex}
              // Keeps the focus on the button, so its blur does not validate a half-made choice.
              onMouseDown={event => event.preventDefault()}
              onMouseEnter={() => setActive(index)}
              onClick={() => choose(index)}
              className={clsx(
                "flex min-h-[44px] cursor-pointer items-center px-4 py-2 text-start text-app-black dark:text-white",
                index === active && "bg-app-red/10 dark:bg-app-red/30",
                index === selectedIndex && "font-semibold"
              )}
            >
              {option.label}
            </li>
          ))}
        </ul>
      </div>
      {error && (
        <p id={`${id}-error`} role="alert" className="text-xs font-semibold text-red-600 dark:text-red-400">
          {error}
        </p>
      )}
    </div>
  );
});

export default CustomDropdown;
