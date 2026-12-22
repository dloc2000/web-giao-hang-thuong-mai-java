import type { HTMLAttributes, ReactNode } from "react";
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from "lucide-react";
import { cn } from "@/lib/cn";

export type AlertVariant = "info" | "success" | "warning" | "danger";

export interface AlertProps extends HTMLAttributes<HTMLDivElement> {
  variant?: AlertVariant;
  title?: string;
  onClose?: () => void;
}

const variantClasses: Record<AlertVariant, string> = {
  info: "bg-info-bg border-info-border text-info",
  success: "bg-success-bg border-success-border text-success",
  warning: "bg-warning-bg border-warning-border text-warning",
  danger: "bg-danger-bg border-danger-border text-danger",
};

const variantIcons: Record<AlertVariant, ReactNode> = {
  info: <Info className="h-4 w-4 shrink-0" aria-hidden="true" />,
  success: <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />,
  warning: <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />,
  danger: <XCircle className="h-4 w-4 shrink-0" aria-hidden="true" />,
};

export function Alert({
  className,
  variant = "info",
  title,
  onClose,
  children,
  ...props
}: AlertProps) {
  return (
    <div
      role={variant === "danger" ? "alert" : "status"}
      className={cn(
        "flex items-start gap-3 rounded-sm border border-l-[3px] px-4 py-3 text-sm",
        variantClasses[variant],
        className
      )}
      {...props}
    >
      <span className="mt-0.5">{variantIcons[variant]}</span>
      <div className="flex-1 min-w-0">
        {title && <p className="font-semibold leading-5">{title}</p>}
        {children && <div className={cn("text-xs leading-5 opacity-95", title && "mt-0.5")}>{children}</div>}
      </div>
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          aria-label="Đóng thông báo"
          className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-xs hover:bg-black/5 cursor-pointer"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
