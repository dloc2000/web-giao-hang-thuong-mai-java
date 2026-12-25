"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Package, Search, ShoppingCart } from "lucide-react";
import { AppHeader } from "@/components/layout/AppHeader";
import { ProductDetailModal } from "@/components/product/ProductDetailModal";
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

function animateFlyToCart(sourceEl: HTMLElement | null, imageUrl?: string | null): Promise<void> {
  if (typeof window === "undefined" || !sourceEl) return Promise.resolve();
  if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return Promise.resolve();

  const targetEl = document.querySelector<HTMLElement>('[data-cart-target="true"]');
  if (!targetEl) return Promise.resolve();

  const from = sourceEl.getBoundingClientRect();
  const to = targetEl.getBoundingClientRect();

  const startX = from.left + from.width / 2;
  const startY = from.top + from.height / 2;
  const endX = to.left + to.width / 2;
  const endY = to.top + to.height / 2;
  const size = 48;

  const flyer = document.createElement("div");
  flyer.setAttribute("aria-hidden", "true");
  Object.assign(flyer.style, {
    position: "fixed",
    left: `${startX - size / 2}px`,
    top: `${startY - size / 2}px`,
    width: `${size}px`,
    height: `${size}px`,
    borderRadius: "4px",
    overflow: "hidden",
    pointerEvents: "none",
    zIndex: "9999",
    border: "2px solid #0f6b4a",
    backgroundColor: "#0f6b4a",
    boxShadow: "0 10px 24px -4px rgba(7, 49, 35, 0.35)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    color: "#ffffff",
    fontSize: "13px",
    fontWeight: "700",
    willChange: "transform, opacity",
  });

  if (imageUrl) {
    const img = document.createElement("img");
    img.src = imageUrl;
    img.alt = "";
    Object.assign(img.style, {
      width: "100%",
      height: "100%",
      objectFit: "cover",
    });
    flyer.appendChild(img);
  } else {
    flyer.textContent = "+1";
  }

  document.body.appendChild(flyer);

  const dx = endX - startX;
  const dy = endY - startY;
  const arcX = dx * 0.45;
  const arcY = Math.min(dy * 0.5 - 90, -70);

  const animation = flyer.animate(
    [
      { transform: "translate3d(0, 0, 0) scale(1.15)", opacity: 1 },
      { transform: `translate3d(${arcX}px, ${arcY}px, 0) scale(0.85)`, opacity: 0.95, offset: 0.48 },
      { transform: `translate3d(${dx}px, ${dy}px, 0) scale(0.25)`, opacity: 0.4 },
    ],
    {
      duration: 580,
      easing: "cubic-bezier(0.22, 1, 0.36, 1)",
      fill: "forwards",
    }
  );

  return animation.finished
    .then(() => undefined)
    .catch(() => undefined)
    .finally(() => {
      flyer.remove();
    });
}

export function StorefrontCatalog() {
  const toast = useToast();
  const [products, setProducts] = useState<ProductResponse[]>([]);
  const [selectedProduct, setSelectedProduct] = useState<ProductResponse | null>(null);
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

  async function handleAddToCart(
    product: ProductResponse,
    triggerEl: HTMLElement | null,
    quantity = 1
  ) {
    const token = getStoredAccessToken();
    if (!token) {
      toast.push({
        variant: "warning",
        title: "Cần đăng nhập",
        description: "Vui lòng bấm Đăng nhập ở góc phải trên để thêm sản phẩm vào giỏ hàng.",
      });
      return;
    }

    const cardEl = triggerEl?.closest<HTMLElement>("[data-product-card]");
    const imageBoxEl = cardEl?.querySelector<HTMLElement>("[data-product-image]") ?? triggerEl;

    setAddingId(product.id);
    try {
      await addCartItem({ productId: product.id, quantity }, token);
      if (triggerEl) {
        await animateFlyToCart(imageBoxEl, product.imageUrl);
      }
      notifyCartUpdated();
      toast.push({
        variant: "success",
        title: "Đã thêm vào giỏ hàng",
        description: `${product.name} × ${quantity}`,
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
    <div className="min-h-screen">
      <AppHeader />

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-6">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="brand" dot>
                Đang mở bán
              </Badge>
              <Badge variant="danger">
                🎄 Giáng sinh an lành
              </Badge>
            </div>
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
                "whitespace-nowrap rounded-xl border px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer",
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
                  "whitespace-nowrap rounded-xl border px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer",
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
                <Card
                  key={product.id}
                  data-product-card="true"
                  interactive
                  role="button"
                  tabIndex={0}
                  onClick={() => setSelectedProduct(product)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setSelectedProduct(product);
                    }
                  }}
                  className="overflow-hidden flex flex-col"
                >
                  <div
                    data-product-image="true"
                    className="relative h-44 w-full overflow-hidden border-b border-border bg-surface-muted flex items-center justify-center"
                  >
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
                        onClick={(e) => {
                          e.stopPropagation();
                          void handleAddToCart(product, e.currentTarget);
                        }}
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

      <ProductDetailModal
        product={selectedProduct}
        onClose={() => setSelectedProduct(null)}
        adding={Boolean(selectedProduct && addingId === selectedProduct.id)}
        onAddToCart={async (product, quantity) => {
          await handleAddToCart(product, null, quantity);
          setSelectedProduct(null);
        }}
      />
    </div>
  );
}
