import React from "react";
import { ExclamationCircleIcon } from "@heroicons/react/20/solid";

/** What is wrong with a field. The icon says so without relying on the colour. */
export function FieldError({ id, children }: { id: string; children: React.ReactNode }) {
  return (
    <p id={id} role="alert" className="flex items-start gap-1 text-xs font-semibold text-red-600 dark:text-red-400">
      <ExclamationCircleIcon className="h-4 w-4 shrink-0" aria-hidden="true" />
      <span>{children}</span>
    </p>
  );
}

export default FieldError;
