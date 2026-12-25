"use client";

import { useEffect, useMemo, useState } from "react";
import { Minus, Package, Scale, ShoppingCart, Tag } from "lucide-react";
import { Badge, Button, Modal, Skeleton } from "@/components/ui";
import { formatCurrencyVND } from "@/lib/format";
import { fetchProductById } from "@/lib/product-api";
import { cn } from "@/lib/cn";
import type { ProductResponse } from "@/types/api";

interface ProductDetailModalProps {
  product: ProductResponse | null;
  onClose: () => void;
  onAddToCart: (product: ProductResponse, quantity: number) => Promise<void>;
  adding: boolean;
}

export function ProductDetailModal({
  product,
  onClose,
  onAddToCart,
  adding,
}: ProductDetailModalProps) {
  const [detail, setDetail] = useState<ProductResponse | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    if (!product) {
      setDetail(null);
      setSelectedImage(null);
      setQuantity(1);
      return;
    }

    setDetail(product);
    setSelectedImage(product.imageUrl ?? null);
    setQuantity(1);

    let cancelled = false;
    setLoadingDetail(true);
    fetchProductById(product.id)
      .then((res) => {
        if (cancelled || !res.data) return;
        setDetail(res.data);
        const primaryImg =
          res.data.images?.find((img) => img.primary)?.imageUrl ??
          res.data.images?.[0]?.imageUrl ??
          res.data.imageUrl ??
          null;
        setSelectedImage(primaryImg);
      })
      .catch(() => {
        // Keep summary preview data if detail fetch fails
      })
      .finally(() => {
        if (!cancelled) setLoadingDetail(false);
      });

    return () => {
      cancelled = true;
    };
  }, [product]);

  const current = detail ?? product;

  const gallery = useMemo(() => {
    if (!current) return [];
    const urls = new Set<string>();
    if (current.imageUrl) urls.add(current.imageUrl);
    for (const img of current.images ?? []) {
      if (img.imageUrl) urls.add(img.imageUrl);
    }
    return Array.from(urls);
  }, [current]);

  if (!current) return null;

  const outOfStock = current.stockQuantity <= 0;
  const maxQuantity = Math.max(1, current.stockQuantity);
  const activeVariants = (current.variants ?? []).filter((v) => v.active);

  return (
    <Modal
      open={Boolean(product)}
      onClose={onClose}
      title="Chi tiết sản phẩm"
      description={current.sku}
      size="lg"
    >
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        {/* Image & Gallery */}
        <div className="space-y-2.5">
          <div className="relative aspect-square w-full overflow-hidden rounded-sm border border-border bg-surface-muted flex items-center justify-center">
            {selectedImage ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={selectedImage}
                alt={current.name}
                className="h-full w-full object-cover"
              />
            ) : (
              <Package className="h-14 w-14 text-ink-muted/40" aria-hidden="true" />
            )}
            <span className="absolute left-2.5 top-2.5">
              <Badge variant="brand">{current.categoryName}</Badge>
            </span>
          </div>

          {gallery.length > 1 && (
            <div className="flex gap-2 overflow-x-auto pb-1">
              {gallery.map((url) => {
                const isSelected = url === selectedImage;
                return (
                  <button
                    key={url}
                    type="button"
                    onClick={() => setSelectedImage(url)}
                    className={cn(
                      "h-14 w-14 shrink-0 overflow-hidden rounded-xs border transition-colors cursor-pointer",
                      isSelected
                        ? "border-brand-600 ring-1 ring-brand-600"
                        : "border-border opacity-75 hover:opacity-100"
                    )}
                    aria-label="Xem ảnh sản phẩm"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={url} alt="" className="h-full w-full object-cover" />
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Product Info */}
        <div className="flex flex-col gap-3 min-w-0">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2 text-xs text-ink-muted">
              <span className="inline-flex items-center gap-1 font-medium uppercase tracking-[0.04em]">
                <Tag className="h-3 w-3" aria-hidden="true" />
                {current.sku}
              </span>
              {current.brand && (
                <>
                  <span>·</span>
                  <span className="font-medium text-ink-secondary">{current.brand}</span>
                </>
              )}
            </div>
            <h3 className="text-xl font-bold leading-snug tracking-[-0.015em] text-ink">
              {current.name}
            </h3>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 rounded-sm border border-border bg-surface-muted/60 px-3.5 py-2.5">
            <span className="text-2xl font-bold text-brand-700 tabular-nums">
              {formatCurrencyVND(current.price)}
            </span>
            <Badge
              variant={
                outOfStock ? "danger" : current.stockQuantity <= 10 ? "warning" : "success"
              }
              dot
            >
              {outOfStock ? "Tạm hết hàng" : `Còn ${current.stockQuantity} sản phẩm`}
            </Badge>
          </div>

          {typeof current.weightGrams === "number" && current.weightGrams > 0 && (
            <p className="inline-flex items-center gap-1.5 text-xs text-ink-secondary">
              <Scale className="h-3.5 w-3.5 text-ink-muted" aria-hidden="true" />
              Khối lượng ước tính:{" "}
              <span className="font-medium text-ink tabular-nums">
                {current.weightGrams.toLocaleString("vi-VN")} g
              </span>
            </p>
          )}

          {activeVariants.length > 0 && (
            <div className="space-y-1.5">
              <p className="text-xs font-semibold uppercase tracking-[0.04em] text-ink-muted">
                Phiên bản
              </p>
              <div className="flex flex-wrap gap-1.5">
                {activeVariants.map((variant) => (
                  <span
                    key={variant.id}
                    className="rounded-xs border border-border bg-surface px-2.5 py-1 text-xs text-ink-secondary"
                  >
                    {variant.name} · {formatCurrencyVND(variant.price)}
                  </span>
                ))}
              </div>
            </div>
          )}

          <div className="space-y-1.5 border-t border-border pt-3">
            <p className="text-xs font-semibold uppercase tracking-[0.04em] text-ink-muted">
              Mô tả sản phẩm
            </p>
            {loadingDetail && !current.shortDescription && !current.description ? (
              <div className="space-y-2">
                <Skeleton className="h-3.5 w-full" />
                <Skeleton className="h-3.5 w-4/5" />
              </div>
            ) : (
              <div className="max-h-36 overflow-y-auto pr-1 text-sm leading-6 text-ink-secondary space-y-1.5">
                {current.shortDescription && (
                  <p className="font-medium text-ink">{current.shortDescription}</p>
                )}
                {current.description ? (
                  <p className="whitespace-pre-line">{current.description}</p>
                ) : (
                  !current.shortDescription && (
                    <p className="text-xs text-ink-muted italic">
                      Chưa có mô tả chi tiết cho sản phẩm này.
                    </p>
                  )
                )}
              </div>
            )}
          </div>

          <div className="mt-auto space-y-3 border-t border-border pt-3">
            {!outOfStock && (
              <div className="flex items-center justify-between gap-3">
                <span className="text-xs font-medium text-ink-secondary">Số lượng</span>
                <div className="inline-flex items-center gap-1 rounded-sm border border-border bg-surface p-0.5">
                  <button
                    type="button"
                    aria-label="Giảm số lượng"
                    disabled={quantity <= 1}
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-xs text-ink hover:bg-surface-muted disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                  >
                    <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <span className="min-w-9 text-center text-sm font-semibold tabular-nums">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    aria-label="Tăng số lượng"
                    disabled={quantity >= maxQuantity}
                    onClick={() => setQuantity((q) => Math.min(maxQuantity, q + 1))}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-xs text-ink hover:bg-surface-muted disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                  >
                    <span className="text-base leading-none font-medium">+</span>
                  </button>
                </div>
              </div>
            )}

            <Button
              size="lg"
              fullWidth
              disabled={outOfStock}
              loading={adding}
              leftIcon={<ShoppingCart className="h-4 w-4" />}
              onClick={() => void onAddToCart(current, quantity)}
            >
              {outOfStock ? "Tạm hết hàng" : "Thêm vào giỏ hàng"}
            </Button>
          </div>
        </div>
      </div>
    </Modal>
  );
}
