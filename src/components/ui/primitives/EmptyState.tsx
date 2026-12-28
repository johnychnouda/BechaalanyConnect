import React from "react";
import clsx from "clsx";
import { Button, ButtonProps } from "./Button";

/**
 * Five hand-rolled empty states existed before this (search modal, search page,
 * my-orders, dashboard transactions, notifications), three of them dead ends
 * with no way forward. This is the shared shape: optional icon, a message, and
 * an optional CTA — modelled on my-orders.tsx's "No orders found. [Browse
 * products]" pattern, which was the one instance that already got this right.
 */

interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: {
    label: string;
    href?: string;
    onClick?: () => void;
    variant?: ButtonProps["variant"];
  };
  /** Anything else that helps, under the main action. */
  children?: React.ReactNode;
  className?: string;
}

export function EmptyState({ icon, title, description, action, children, className }: EmptyStateProps) {
  return (
    <div className={clsx("flex flex-col items-center justify-center text-center py-8 px-4 gap-2", className)}>
      {icon && (
        <div className="text-neutral-400 dark:text-gray-500 mb-1" aria-hidden="true">
          {icon}
        </div>
      )}
      <p className="font-medium text-app-black dark:text-white">{title}</p>
      {description && (
        <p className="text-sm text-gray-600 dark:text-gray-300 max-w-sm">{description}</p>
      )}
      {action && (
        <div className="mt-3">
          {action.href ? (
            <Button href={action.href} className="min-h-[44px]" variant={action.variant ?? "primary"}>
              {action.label}
            </Button>
          ) : (
            <Button onClick={action.onClick} className="min-h-[44px]" variant={action.variant ?? "primary"}>
              {action.label}
            </Button>
          )}
        </div>
      )}
      {children}
    </div>
  );
}

export default EmptyState;
