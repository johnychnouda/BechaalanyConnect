import React, { Children, useId, isValidElement, cloneElement } from "react";
import clsx from "clsx";

/**
 * Label + hint + error chrome around a single form control, with the
 * accessibility wiring that did not exist anywhere in the codebase before:
 * an id shared between the label and control, `aria-invalid` set on the
 * control whenever `error` is present, and `aria-describedby` pointing at the
 * hint/error text (rendered with `role="alert"` so screen readers announce it
 * when it appears, matching the react-hook-form error already being tracked
 * per-field — this only adds the missing plumbing).
 *
 * `children` is a single form control (Input/Textarea/select component), or a plain
 * wrapper around one, as when an inline show/hide-password button sits beside the Input.
 * The control is found and cloned to inject its id and error wiring, so call sites never
 * pass them. A raw <input> gets `aria-invalid` instead of `invalid`, which is not an
 * attribute of a DOM node.
 */

type ControlProps = { id?: string; invalid?: boolean; "aria-describedby"?: string };

interface FormFieldProps {
  label?: string;
  hint?: string;
  error?: string;
  required?: boolean;
  className?: string;
  children: React.ReactNode;
}

export function FormField({ label, hint, error, required, className, children }: FormFieldProps) {
  const generatedId = useId();
  const describedBy = error ? `${generatedId}-error` : hint ? `${generatedId}-hint` : undefined;

  let controlId = generatedId;
  let wired = false;
  const wire = (node: React.ReactNode): React.ReactNode => {
    if (wired || !isValidElement(node)) return node;
    // Our own components are forwardRef objects; a raw JSX host tag has a string `type`.
    if (typeof node.type !== "string") {
      wired = true;
      const element = node as React.ReactElement<ControlProps>;
      controlId = element.props.id ?? generatedId;
      return cloneElement(element, { id: controlId, invalid: Boolean(error), "aria-describedby": describedBy });
    }
    if (node.type === "input" || node.type === "textarea") {
      wired = true;
      return cloneElement(node as React.ReactElement<React.InputHTMLAttributes<HTMLInputElement>>, {
        id: controlId,
        "aria-invalid": Boolean(error) || undefined,
        "aria-describedby": describedBy,
      });
    }
    const wrapper = node as React.ReactElement<{ children?: React.ReactNode }>;
    if (!wrapper.props.children) return node;
    return cloneElement(wrapper, {}, ...(Children.toArray(wrapper.props.children).map(wire)));
  };
  const control = wire(children);

  return (
    <div className={clsx("flex flex-col gap-1.5", className)}>
      {label && (
        <label
          htmlFor={controlId}
          className="text-sm font-semibold text-app-black dark:text-white text-start"
        >
          {label}
          {required && <span className="text-app-red ml-1 rtl:mr-1 rtl:ml-0">*</span>}
        </label>
      )}
      {control}
      {error ? (
        <p id={`${generatedId}-error`} role="alert" className="text-xs font-semibold text-red-600 dark:text-red-400">
          {error}
        </p>
      ) : hint ? (
        <p id={`${generatedId}-hint`} className="text-xs text-gray-600 dark:text-gray-400">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export default FormField;
