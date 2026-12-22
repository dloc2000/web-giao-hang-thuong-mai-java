import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/cn";
import { Button } from "./Button";

export interface PaginationProps {
  /** 0-indexed page number matching backend PageResponse<T>.page */
  page: number;
  totalPages: number;
  totalElements?: number;
  onPageChange: (nextPage: number) => void;
  className?: string;
}

export function Pagination({
  page,
  totalPages,
  totalElements,
  onPageChange,
  className,
}: PaginationProps) {
  if (totalPages <= 1) return null;

  const isFirst = page <= 0;
  const isLast = page >= totalPages - 1;

  const pages = Array.from({ length: totalPages }, (_, index) => index).filter((index) => {
    if (totalPages <= 7) return true;
    return index === 0 || index === totalPages - 1 || Math.abs(index - page) <= 1;
  });

  return (
    <nav
      aria-label="Phân trang"
      className={cn("flex flex-wrap items-center justify-between gap-3", className)}
    >
      <p className="text-xs text-ink-muted tabular-nums">
        Trang <span className="font-semibold text-ink">{page + 1}</span> / {totalPages}
        {typeof totalElements === "number" && (
          <span> · {totalElements.toLocaleString("vi-VN")} mục</span>
        )}
      </p>

      <div className="flex items-center gap-1">
        <Button
          variant="outline"
          size="sm"
          disabled={isFirst}
          onClick={() => onPageChange(page - 1)}
          leftIcon={<ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />}
        >
          Trước
        </Button>

        {pages.map((pageIndex, i) => {
          const prev = pages[i - 1];
          const showEllipsis = prev !== undefined && pageIndex - prev > 1;
          const active = pageIndex === page;

          return (
            <span key={pageIndex} className="inline-flex items-center gap-1">
              {showEllipsis && (
                <span className="px-1.5 text-xs text-ink-muted" aria-hidden="true">
                  …
                </span>
              )}
              <button
                type="button"
                aria-current={active ? "page" : undefined}
                onClick={() => onPageChange(pageIndex)}
                className={cn(
                  "h-8 min-w-8 rounded-sm border px-2 text-xs font-medium tabular-nums cursor-pointer",
                  "transition-colors duration-150",
                  active
                    ? "border-brand-700 bg-brand-600 text-white"
                    : "border-border bg-surface text-ink-secondary hover:border-brand-600 hover:text-ink"
                )}
              >
                {pageIndex + 1}
              </button>
            </span>
          );
        })}

        <Button
          variant="outline"
          size="sm"
          disabled={isLast}
          onClick={() => onPageChange(page + 1)}
          rightIcon={<ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />}
        >
          Sau
        </Button>
      </div>
    </nav>
  );
}
