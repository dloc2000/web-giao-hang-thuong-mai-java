import { forwardRef, useId, type SelectHTMLAttributes } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/cn";

export interface SelectOption {
  label: string;
  value: string;
  disabled?: boolean;
}

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  helperText?: string;
  error?: string;
  options: SelectOption[];
  placeholder?: string;
  wrapperClassName?: string;
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  (
    {
      className,
      wrapperClassName,
      id,
      label,
      helperText,
      error,
      options,
      placeholder,
      required,
      ...props
    },
    ref
  ) => {
    const autoId = useId();
    const selectId = id ?? autoId;
    const descriptionId = error ? `${selectId}-error` : helperText ? `${selectId}-help` : undefined;

    return (
      <div className={cn("flex flex-col gap-1.5", wrapperClassName)}>
        {label && (
          <label htmlFor={selectId} className="text-sm font-medium text-ink">
            {label}
            {required && (
              <span className="ml-0.5 text-danger" aria-hidden="true">
                *
              </span>
            )}
          </label>
        )}
        <div className="relative flex items-center">
          <select
            ref={ref}
            id={selectId}
            required={required}
            aria-invalid={error ? true : undefined}
            aria-describedby={descriptionId}
            className={cn(
              "h-10 w-full appearance-none rounded-sm border bg-surface pl-3 pr-9 text-sm text-ink",
              "transition-colors duration-150 cursor-pointer",
              "focus:outline-none focus:border-brand-600 focus:shadow-[var(--shadow-focus)]",
              "disabled:bg-surface-muted disabled:text-ink-muted disabled:cursor-not-allowed",
              error ? "border-danger focus:border-danger" : "border-border-strong",
              className
            )}
            {...props}
          >
            {placeholder && (
              <option value="" disabled>
                {placeholder}
              </option>
            )}
            {options.map((opt) => (
              <option key={opt.value} value={opt.value} disabled={opt.disabled}>
                {opt.label}
              </option>
            ))}
          </select>
          <ChevronDown
            className="pointer-events-none absolute right-3 h-4 w-4 text-ink-muted"
            aria-hidden="true"
          />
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

Select.displayName = "Select";
