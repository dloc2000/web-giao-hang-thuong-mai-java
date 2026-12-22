"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Package, Search, ShoppingCart } from "lucide-react";
import { AppHeader } from "@/components/layout/AppHeader";
import {
  Alert,
  Badge,
  Button,
  Card,
  CardContent,
  EmptyState,
  Input,
  Pagination,
  Skeleton,
  useToast,
} from "@/components/ui";
import { extractApiErrorMessage, getStoredAccessToken } from "@/lib/auth";
import { addCartItem, notifyCartUpdated } from "@/lib/cart-api";
import { cn } from "@/lib/cn";
import { formatCurrencyVND } from "@/lib/format";
import { fetchCategories, fetchProducts } from "@/lib/product-api";
import type { CategoryResponse, ProductResponse } from "@/types/api";

const PAGE_SIZE = 12;

export function StorefrontCatalog() {
  const toast = useToast();
  const [products, setProducts] = useState<ProductResponse[]>([]);
  const [addingId, setAddingId] = useState<string | null>(null);
  const [categories, setCategories] = useState<CategoryResponse[]>([]);
  const [selectedCategory, setSelectedCategory] = useState("");
  const [keywordInput, setKeywordInput] = useState("");
  const [appliedKeyword, setAppliedKeyword] = useState("");
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadCategories = useCallback(async () => {
    try {
      const response = await fetchCategories(false);
      setCategories(response.data ?? []);
    } catch {
      setCategories([]);
    }
  }, []);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetchProducts({
        keyword: appliedKeyword || undefined,
        categoryId: selectedCategory || undefined,
        active: true,
        page,
        size: PAGE_SIZE,
        sort: "createdAt,desc",
      });
      const data = response.data;
      setProducts(data?.items ?? []);
      setTotalPages(data?.totalPages ?? 0);
      setTotalElements(data?.totalElements ?? 0);
    } catch (err) {
      setError(extractApiErrorMessage(err, "Không thể tải danh sách sản phẩm"));
    } finally {
      setLoading(false);
    }
  }, [appliedKeyword, page, selectedCategory]);

  useEffect(() => {
    void loadCategories();
  }, [loadCategories]);

  useEffect(() => {
    void loadProducts();
  }, [loadProducts]);

  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPage(0);
    setAppliedKeyword(keywordInput.trim());
  }

  function handleSelectCategory(categoryId: string) {
    setSelectedCategory(categoryId);
    setPage(0);
  }

  async function handleAddToCart(product: ProductResponse) {
    const token = getStoredAccessToken();
    if (!token) {
      toast.push({
        variant: "warning",
        title: "Cần đăng nhập",
        description: "Vui lòng bấm Đăng nhập ở góc phải trên để thêm sản phẩm vào giỏ hàng.",
      });
      return;
    }

    setAddingId(product.id);
    try {
      await addCartItem({ productId: product.id, quantity: 1 }, token);
      notifyCartUpdated();
      toast.push({
        variant: "success",
        title: "Đã thêm vào giỏ hàng",
        description: `${product.name} × 1`,
      });
    } catch (err) {
      toast.push({
        variant: "error",
        title: "Không thể thêm vào giỏ",
        description: extractApiErrorMessage(err),
      });
    } finally {
      setAddingId(null);
    }
  }

  return (
    <div className="min-h-screen bg-canvas">
      <AppHeader />

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-6">
          <div>
            <Badge variant="brand" dot>
              Đang mở bán
            </Badge>
            <h1 className="mt-2.5 text-3xl font-bold tracking-[-0.025em] text-ink">
              Sản phẩm nổi bật
            </h1>
            <p className="mt-1 text-sm text-ink-secondary">
              Hiển thị trực tiếp các sản phẩm được cập nhật từ hệ thống quản lý.
              {!loading && totalElements > 0 && ` (${totalElements.toLocaleString("vi-VN")} sản phẩm)`}
            </p>
          </div>

          <form onSubmit={handleSearch} className="flex w-full gap-2 sm:w-auto">
            <Input
              wrapperClassName="flex-1 sm:w-72"
              placeholder="Tìm tên sản phẩm hoặc SKU..."
              leftIcon={<Search className="h-4 w-4" />}
              value={keywordInput}
              onChange={(e) => setKeywordInput(e.target.value)}
            />
            <Button type="submit">Tìm</Button>
          </form>
        </div>

        {categories.length > 0 && (
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => handleSelectCategory("")}
              className={cn(
                "whitespace-nowrap rounded-sm border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer",
                selectedCategory === ""
                  ? "border-brand-700 bg-brand-600 text-white"
                  : "border-border bg-surface text-ink-secondary hover:border-brand-600 hover:text-ink"
              )}
            >
              Tất cả danh mục
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => handleSelectCategory(cat.id)}
                className={cn(
                  "whitespace-nowrap rounded-sm border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer",
                  selectedCategory === cat.id
                    ? "border-brand-700 bg-brand-600 text-white"
                    : "border-border bg-surface text-ink-secondary hover:border-brand-600 hover:text-ink"
                )}
              >
                {cat.name}
              </button>
            ))}
          </div>
        )}

        {error && (
          <Alert variant="danger" title="Lỗi tải sản phẩm">
            {error}
          </Alert>
        )}

        {loading ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 8 }).map((_, idx) => (
              <Card key={idx}>
                <Skeleton className="h-44 w-full rounded-none" />
                <CardContent className="space-y-2.5">
                  <Skeleton className="h-4 w-1/3" />
                  <Skeleton className="h-5 w-4/5" />
                  <Skeleton className="h-5 w-1/2" />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : products.length === 0 ? (
          <EmptyState
            icon={<Package className="h-5 w-5" aria-hidden="true" />}
            title="Chưa có sản phẩm nào"
            description={
              appliedKeyword || selectedCategory
                ? "Không tìm thấy sản phẩm phù hợp với bộ lọc hiện tại."
                : "Đăng nhập tài khoản ADMIN để thêm sản phẩm đầu tiên tại mục Quản lý."
            }
            action={
              (appliedKeyword || selectedCategory) ? (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setKeywordInput("");
                    setAppliedKeyword("");
                    setSelectedCategory("");
                    setPage(0);
                  }}
                >
                  Xem tất cả sản phẩm
                </Button>
              ) : undefined
            }
          />
        ) : (
          <>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {products.map((product) => (
                <Card key={product.id} className="overflow-hidden flex flex-col">
                  <div className="relative h-44 w-full overflow-hidden border-b border-border bg-surface-muted flex items-center justify-center">
                    {product.imageUrl ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={product.imageUrl}
                        alt={product.name}
                        className="h-full w-full object-cover transition-transform duration-200 hover:scale-[1.03]"
                      />
                    ) : (
                      <Package className="h-10 w-10 text-ink-muted/50" aria-hidden="true" />
                    )}
                    <span className="absolute left-2.5 top-2.5">
                      <Badge variant="brand">{product.categoryName}</Badge>
                    </span>
                  </div>

                  <CardContent className="flex flex-1 flex-col gap-2 p-4">
                    <p className="text-[11px] font-medium uppercase tracking-[0.04em] text-ink-muted">
                      {product.sku}
                    </p>
                    <h2 className="line-clamp-2 text-sm font-semibold text-ink leading-5 min-h-[2.5rem]">
                      {product.name}
                    </h2>
                    <div className="mt-auto space-y-2.5 pt-2 border-t border-border">
                      <div className="flex items-end justify-between gap-2">
                        <span className="text-base font-bold text-brand-700 tabular-nums">
                          {formatCurrencyVND(product.price)}
                        </span>
                        <Badge
                          variant={
                            product.stockQuantity === 0
                              ? "danger"
                              : product.stockQuantity <= 10
                                ? "warning"
                                : "success"
                          }
                        >
                          {product.stockQuantity === 0 ? "Hết hàng" : `Còn ${product.stockQuantity}`}
                        </Badge>
                      </div>
                      <Button
                        size="sm"
                        fullWidth
                        variant={product.stockQuantity === 0 ? "outline" : "secondary"}
                        disabled={product.stockQuantity === 0}
                        loading={addingId === product.id}
                        leftIcon={<ShoppingCart className="h-3.5 w-3.5" />}
                        onClick={() => void handleAddToCart(product)}
                      >
                        {product.stockQuantity === 0 ? "Tạm hết hàng" : "Thêm vào giỏ"}
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>

            <Pagination
              page={page}
              totalPages={totalPages}
              totalElements={totalElements}
              onPageChange={setPage}
            />
          </>
        )}
      </main>
    </div>
  );
}
