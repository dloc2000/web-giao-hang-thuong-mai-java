import { forwardRef, useId, type TextareaHTMLAttributes } from "react";
import { cn } from "@/lib/cn";

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  helperText?: string;
  error?: string;
  wrapperClassName?: string;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, wrapperClassName, id, label, helperText, error, required, rows = 4, ...props }, ref) => {
    const autoId = useId();
    const textareaId = id ?? autoId;
    const descriptionId = error ? `${textareaId}-error` : helperText ? `${textareaId}-help` : undefined;

    return (
      <div className={cn("flex flex-col gap-1.5", wrapperClassName)}>
        {label && (
          <label htmlFor={textareaId} className="text-sm font-medium text-ink">
            {label}
            {required && (
              <span className="ml-0.5 text-danger" aria-hidden="true">
                *
              </span>
            )}
          </label>
        )}
        <textarea
          ref={ref}
          id={textareaId}
          rows={rows}
          required={required}
          aria-invalid={error ? true : undefined}
          aria-describedby={descriptionId}
          className={cn(
            "w-full rounded-sm border bg-surface px-3 py-2.5 text-sm text-ink",
            "placeholder:text-ink-muted/80 transition-colors duration-150 resize-y",
            "focus:outline-none focus:border-brand-600 focus:shadow-[var(--shadow-focus)]",
            "disabled:bg-surface-muted disabled:text-ink-muted disabled:cursor-not-allowed",
            error ? "border-danger focus:border-danger" : "border-border-strong",
            className
          )}
          {...props}
        />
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

Textarea.displayName = "Textarea";
