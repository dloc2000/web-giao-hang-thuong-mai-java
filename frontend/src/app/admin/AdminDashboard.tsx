"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AlertTriangle, ArrowRight, Package, Tags } from "lucide-react";
import { Alert, Button, Card, CardContent, Skeleton } from "@/components/ui";
import { extractApiErrorMessage, getStoredAccessToken } from "@/lib/auth";
import { fetchCategories, fetchProducts } from "@/lib/product-api";

export function AdminDashboard() {
  const [totalProducts, setTotalProducts] = useState(0);
  const [totalCategories, setTotalCategories] = useState(0);
  const [lowStockCount, setLowStockCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function loadSummary() {
      setLoading(true);
      setError(null);
      try {
        const token = getStoredAccessToken();
        const [productsRes, categoriesRes] = await Promise.all([
          fetchProducts({ page: 0, size: 100, sort: "createdAt,desc" }, token),
          fetchCategories(true, token),
        ]);
        if (cancelled) return;
        const items = productsRes.data?.items ?? [];
        setTotalProducts(productsRes.data?.totalElements ?? items.length);
        setTotalCategories(categoriesRes.data?.length ?? 0);
        setLowStockCount(items.filter((p) => p.active && p.stockQuantity <= 10).length);
      } catch (err) {
        if (!cancelled) {
          setError(extractApiErrorMessage(err, "Không thể tải số liệu tổng quan"));
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void loadSummary();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-[-0.02em] text-ink">
          Tổng quan quản lý
        </h1>
        <p className="mt-1 text-sm text-ink-secondary">
          Theo dõi nhanh danh mục, sản phẩm và truy cập các công cụ quản trị bên trái.
        </p>
      </div>

      {error && (
        <Alert variant="danger" title="Lỗi tải số liệu">
          {error}
        </Alert>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card accent>
          <CardContent className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-medium uppercase tracking-[0.04em] text-ink-muted">
                Tổng sản phẩm
              </p>
              {loading ? (
                <Skeleton className="mt-2 h-8 w-16" />
              ) : (
                <p className="mt-1 text-3xl font-bold text-ink tabular-nums">{totalProducts}</p>
              )}
            </div>
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-sm border border-brand-200 bg-brand-50 text-brand-700">
              <Package className="h-5 w-5" aria-hidden="true" />
            </span>
          </CardContent>
        </Card>

        <Card accent>
          <CardContent className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-medium uppercase tracking-[0.04em] text-ink-muted">
                Tổng danh mục
              </p>
              {loading ? (
                <Skeleton className="mt-2 h-8 w-16" />
              ) : (
                <p className="mt-1 text-3xl font-bold text-ink tabular-nums">{totalCategories}</p>
              )}
            </div>
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-sm border border-brand-200 bg-brand-50 text-brand-700">
              <Tags className="h-5 w-5" aria-hidden="true" />
            </span>
          </CardContent>
        </Card>

        <Card accent>
          <CardContent className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-medium uppercase tracking-[0.04em] text-ink-muted">
                Sắp hết hàng (≤ 10)
              </p>
              {loading ? (
                <Skeleton className="mt-2 h-8 w-16" />
              ) : (
                <p className="mt-1 text-3xl font-bold text-warning tabular-nums">{lowStockCount}</p>
              )}
            </div>
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-sm border border-warning-border bg-warning-bg text-warning">
              <AlertTriangle className="h-5 w-5" aria-hidden="true" />
            </span>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Card interactive>
          <CardContent className="flex flex-col gap-3">
            <h2 className="text-base font-semibold text-ink">Quản lý sản phẩm</h2>
            <p className="text-xs text-ink-muted leading-5">
              Thêm mới, chỉnh sửa thông tin, giá bán, tồn kho và ẩn sản phẩm khỏi cửa hàng.
            </p>
            <div>
              <Link href="/admin/products">
                <Button size="sm" rightIcon={<ArrowRight className="h-3.5 w-3.5" />}>
                  Mở quản lý sản phẩm
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>

        <Card interactive>
          <CardContent className="flex flex-col gap-3">
            <h2 className="text-base font-semibold text-ink">Quản lý danh mục</h2>
            <p className="text-xs text-ink-muted leading-5">
              Tạo nhóm hàng hóa, chuẩn hóa slug tiếng Việt và quản lý trạng thái hiển thị.
            </p>
            <div>
              <Link href="/admin/categories">
                <Button size="sm" variant="outline" rightIcon={<ArrowRight className="h-3.5 w-3.5" />}>
                  Mở quản lý danh mục
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
