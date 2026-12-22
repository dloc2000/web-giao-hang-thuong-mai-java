export function formatVnd(amount: number): string {
  return new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatPriceRange(minPrice: number, maxPrice: number): string {
  if (minPrice === maxPrice) {
    return formatVnd(minPrice);
  }
  return `${formatVnd(minPrice)} – ${formatVnd(maxPrice)}`;
}

export function formatDateTime(iso: string): string {
  return new Intl.DateTimeFormat("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}

export function extractErrorMessage(err: unknown, fallback = "Đã có lỗi xảy ra"): string {
  if (err && typeof err === "object") {
    const record = err as { message?: string; errors?: Record<string, string> };
    if (record.errors && Object.keys(record.errors).length > 0) {
      const firstError = Object.values(record.errors)[0];
      return firstError || record.message || fallback;
    }
    if (record.message) {
      return record.message;
    }
  }
  if (err instanceof Error) {
    return err.message;
  }
  return fallback;
}
