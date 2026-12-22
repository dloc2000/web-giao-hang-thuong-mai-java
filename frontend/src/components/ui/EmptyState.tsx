import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export interface EmptyStateProps {
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}

export function EmptyState({ icon, title, description, action, className }: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center rounded-sm border border-dashed border-border-strong",
        "bg-surface px-6 py-12 text-center",
        className
      )}
    >
      {icon && (
        <div className="mb-3 inline-flex h-11 w-11 items-center justify-center rounded-sm border border-brand-200 bg-brand-50 text-brand-700">
          {icon}
        </div>
      )}
      <h3 className="text-sm font-semibold text-ink">{title}</h3>
      {description && (
        <p className="mt-1 max-w-sm text-xs text-ink-muted leading-5">{description}</p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
