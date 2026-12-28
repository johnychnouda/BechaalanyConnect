import React, { useState } from "react";
import clsx from "clsx";
import { EyeIcon, EyeSlashIcon } from "@heroicons/react/24/outline";
import { Input } from "@/components/ui/primitives/Input";
import { useLanguage } from "@/hooks/use-language";

type PasswordInputProps = Omit<React.ComponentProps<typeof Input>, "type">;

/** A password field with its show/hide button. Works inside FormField like a plain Input. */
const PasswordInput = React.forwardRef<HTMLInputElement, PasswordInputProps>(function PasswordInput(
  { className, ...props },
  ref
) {
  const { isRTL } = useLanguage();
  const [shown, setShown] = useState(false);
  const Icon = shown ? EyeSlashIcon : EyeIcon;

  return (
    <div className="relative w-full">
      <Input ref={ref} {...props} type={shown ? "text" : "password"} className={clsx("pe-12", className)} />
      <button
        type="button"
        onClick={() => setShown(value => !value)}
        aria-label={isRTL ? (shown ? "إخفاء كلمة المرور" : "إظهار كلمة المرور") : shown ? "Hide password" : "Show password"}
        className="absolute end-0 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full text-app-red hover:bg-app-red/10"
      >
        <Icon className="h-5 w-5" aria-hidden="true" />
      </button>
    </div>
  );
});

export default PasswordInput;
