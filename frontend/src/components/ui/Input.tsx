import { forwardRef, useId, type InputHTMLAttributes, type ReactNode } from "react";
import { cn } from "@/lib/cn";

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  helperText?: string;
  error?: string;
  leftIcon?: ReactNode;
  rightAdornment?: ReactNode;
  wrapperClassName?: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  (
    {
      className,
      wrapperClassName,
      id,
      label,
      helperText,
      error,
      leftIcon,
      rightAdornment,
      required,
      ...props
    },
    ref
  ) => {
    const autoId = useId();
    const inputId = id ?? autoId;
    const descriptionId = error ? `${inputId}-error` : helperText ? `${inputId}-help` : undefined;

    return (
      <div className={cn("flex flex-col gap-1.5", wrapperClassName)}>
        {label && (
          <label htmlFor={inputId} className="text-sm font-medium text-ink">
            {label}
            {required && (
              <span className="ml-0.5 text-danger" aria-hidden="true">
                *
              </span>
            )}
          </label>
        )}

        <div className="relative flex items-center">
          {leftIcon && (
            <span
              className="pointer-events-none absolute left-3 inline-flex text-ink-muted"
              aria-hidden="true"
            >
              {leftIcon}
            </span>
          )}
          <input
            ref={ref}
            id={inputId}
            required={required}
            aria-invalid={error ? true : undefined}
            aria-describedby={descriptionId}
            className={cn(
              "h-10 w-full rounded-sm border bg-surface px-3 text-sm text-ink",
              "placeholder:text-ink-muted/80 transition-colors duration-150",
              "focus:outline-none focus:border-brand-600 focus:shadow-[var(--shadow-focus)]",
              "disabled:bg-surface-muted disabled:text-ink-muted disabled:cursor-not-allowed",
              error ? "border-danger focus:border-danger" : "border-border-strong",
              Boolean(leftIcon) && "pl-9",
              Boolean(rightAdornment) && "pr-10",
              className
            )}
            {...props}
          />
          {rightAdornment && (
            <span className="absolute right-2.5 inline-flex items-center text-ink-muted">
              {rightAdornment}
            </span>
          )}
        </div>

        {error ? (
          <p id={descriptionId} role="alert" className="text-xs font-medium text-danger">
            {error}
          </p>
        ) : (
          helperText && (
            <p id={descriptionId} className="text-xs text-ink-muted">
              {helperText}
            </p>
          )
        )}
      </div>
    );
  }
);

Input.displayName = "Input";
