"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  Boxes,
  CheckCircle2,
  FolderTree,
  LayoutGrid,
  List,
  LogOut,
  Package,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
} from "lucide-react";
import { clearSession, getStoredSession, type StoredSession } from "@/lib/auth";
import { extractErrorMessage, formatPriceRange } from "@/lib/format";
import {
  deleteProduct,
  fetchCategories,
  fetchProducts,
  fetchProductSummary,
  updateProductStatus,
} from "@/lib/product-api";
import type {
  CategoryResponse,
  ProductResponse,
  ProductStatus,
  ProductSummaryResponse,
} from "@/types/product";
import { AdminAuthModal } from "./AdminAuthModal";
import { CategoryDrawer } from "./CategoryDrawer";
import { InventoryDrawer } from "./InventoryDrawer";
import { ProductDrawer } from "./ProductDrawer";

const STATUS_META: Record<ProductStatus, { label: string; dot: string; badge: string }> = {
  ACTIVE: {
    label: "Đang bán",
    dot: "bg-emerald-500",
    badge: "bg-emerald-50 text-emerald-700 ring-emerald-200/70",
  },
  DRAFT: {
    label: "Bản nháp",
    dot: "bg-amber-500",
    badge: "bg-amber-50 text-amber-700 ring-amber-200/70",
  },
  INACTIVE: {
    label: "Tạm ẩn",
    dot: "bg-slate-400",
    badge: "bg-slate-100 text-slate-600 ring-slate-200",
  },
  ARCHIVED: {
    label: "Lưu trữ",
    dot: "bg-rose-400",
    badge: "bg-rose-50 text-rose-700 ring-rose-200/70",
  },
};

const STATUS_TABS: { value: ProductStatus | ""; label: string }[] = [
  { value: "", label: "Tất cả" },
  { value: "ACTIVE", label: "Đang bán" },
  { value: "DRAFT", label: "Bản nháp" },
  { value: "INACTIVE", label: "Tạm ẩn" },
];

export function ProductWorkspace() {
  const [session, setSession] = useState<StoredSession | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);

  const [categories, setCategories] = useState<CategoryResponse[]>([]);
  const [products, setProducts] = useState<ProductResponse[]>([]);
  const [summary, setSummary] = useState<ProductSummaryResponse>({
    totalProducts: 0,
    activeProducts: 0,
    draftProducts: 0,
    lowStockVariants: 0,
    totalStockQuantity: 0,
  });

  const [keyword, setKeyword] = useState("");
  const [debouncedKeyword, setDebouncedKeyword] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState<ProductStatus | "">("");
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);
  const [viewMode, setViewMode] = useState<"table" | "grid">("table");

  const [loading, setLoading] = useState(true);
  const [apiError, setApiError] = useState<string | null>(null);

  const [productDrawerOpen, setProductDrawerOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<ProductResponse | null>(null);
  const [categoryDrawerOpen, setCategoryDrawerOpen] = useState(false);
  const [inventoryProduct, setInventoryProduct] = useState<ProductResponse | null>(null);

  const [toast, setToast] = useState<{ message: string; tone: "success" | "error" } | null>(null);

  const notify = useCallback((message: string, tone: "success" | "error" = "success") => {
    setToast({ message, tone });
    window.setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev));
    }, 3200);
  }, []);

  useEffect(() => {
    setSession(getStoredSession());
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedKeyword(keyword);
      setPage(0);
    }, 280);
    return () => window.clearTimeout(timer);
  }, [keyword]);

  const loadCategories = useCallback(async () => {
    try {
      const list = await fetchCategories(false);
      setCategories(list);
    } catch {
      // Handled by main load state
    }
  }, []);

  const loadData = useCallback(async () => {
    setLoading(true);
    setApiError(null);
    try {
      const [pageData, summaryData, catList] = await Promise.all([
        fetchProducts({
          keyword: debouncedKeyword,
          categoryId: categoryFilter || undefined,
          status: statusFilter,
          page,
          size: 12,
        }),
        fetchProductSummary(),
        fetchCategories(false),
      ]);
      setProducts(pageData.items);
      setTotalPages(pageData.totalPages);
      setTotalElements(pageData.totalElements);
      setSummary(summaryData);
      setCategories(catList);

      setInventoryProduct((prev) =>
        prev ? pageData.items.find((item) => item.id === prev.id) ?? prev : null
      );
    } catch (err) {
      setApiError(
        extractErrorMessage(
          err,
          "Không thể kết nối Backend API. Hãy kiểm tra Spring Boot đang chạy tại cổng 8080."
        )
      );
    } finally {
      setLoading(false);
    }
  }, [debouncedKeyword, categoryFilter, statusFilter, page]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  function requireAdminOrRun(action: () => void) {
    if (!session?.accessToken) {
      setAuthModalOpen(true);
      return;
    }
    action();
  }

  async function handleQuickStatusChange(product: ProductResponse, nextStatus: ProductStatus) {
    if (!session?.accessToken) {
      setAuthModalOpen(true);
      return;
    }
    try {
      await updateProductStatus(product.id, nextStatus, session.accessToken);
      notify(`Đã chuyển "${product.name}" sang ${STATUS_META[nextStatus].label}`);
      await loadData();
    } catch (err) {
      notify(extractErrorMessage(err, "Không thể đổi trạng thái"), "error");
    }
  }

  async function handleDeleteProduct(product: ProductResponse) {
    if (!session?.accessToken) {
      setAuthModalOpen(true);
      return;
    }
    if (!window.confirm(`Xóa sản phẩm "${product.name}" khỏi danh sách bán?`)) return;
    try {
      await deleteProduct(product.id, session.accessToken);
      notify(`Đã xóa "${product.name}"`);
      await loadData();
    } catch (err) {
      notify(extractErrorMessage(err, "Không thể xóa sản phẩm"), "error");
    }
  }

  function handleLogout() {
    clearSession();
    setSession(null);
    notify("Đã đăng xuất phiên quản trị");
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900">
      {/* Minimalist Top Bar */}
      <header className="sticky top-0 z-30 border-b border-slate-200/75 bg-white/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-900 text-white shadow-sm">
              <Sparkles className="h-4 w-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-sm font-bold tracking-tight text-slate-900 sm:text-base">
                  GiaoHang Commerce
                </h1>
                <span className="hidden rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600 sm:inline-block">
                  Catalog Studio
                </span>
              </div>
              <p className="hidden text-xs text-slate-500 sm:block">
                Quản trị sản phẩm, biến thể SKU và tồn kho
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-2.5">
            <button
              type="button"
              onClick={() => setCategoryDrawerOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50"
            >
              <FolderTree className="h-3.5 w-3.5 text-slate-500" />
              <span className="hidden sm:inline">Danh mục</span>
              <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-600">
                {categories.length}
              </span>
            </button>

            {session ? (
              <div className="flex items-center gap-1.5 rounded-xl border border-emerald-200/80 bg-emerald-50/70 px-2.5 py-1.5 text-xs">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                <span className="hidden max-w-[140px] truncate font-semibold text-emerald-900 md:inline">
                  {session.user.fullName}
                </span>
                <button
                  type="button"
                  onClick={handleLogout}
                  title="Đăng xuất"
                  className="rounded-lg p-1 text-emerald-700 transition hover:bg-emerald-100"
                >
                  <LogOut className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setAuthModalOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50"
              >
                <ShieldCheck className="h-3.5 w-3.5 text-indigo-600" />
                Admin
              </button>
            )}

            <button
              type="button"
              onClick={() =>
                requireAdminOrRun(() => {
                  setEditingProduct(null);
                  setProductDrawerOpen(true);
                })
              }
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-slate-800 sm:px-4"
            >
              <Plus className="h-4 w-4" />
              <span>Sản phẩm mới</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        {/* Compact KPI Strip */}
        <section className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-soft">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>Tổng sản phẩm</span>
              <Package className="h-4 w-4 text-slate-400" />
            </div>
            <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
              {summary.totalProducts}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-400">
              {summary.draftProducts} bản nháp chờ duyệt
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-soft">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>Đang mở bán</span>
              <CheckCircle2 className="h-4 w-4 text-emerald-500" />
            </div>
            <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
              {summary.activeProducts}
            </p>
            <p className="mt-0.5 text-[11px] text-emerald-600">Hiển thị trên gian hàng</p>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-soft">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>SKU sắp hết hàng</span>
              <AlertTriangle className="h-4 w-4 text-amber-500" />
            </div>
            <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
              {summary.lowStockVariants}
            </p>
            <p className="mt-0.5 text-[11px] text-amber-600">Khả dụng ≤ 10 sản phẩm</p>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-soft">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>Tổng tồn kho</span>
              <Boxes className="h-4 w-4 text-indigo-500" />
            </div>
            <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
              {summary.totalStockQuantity.toLocaleString("vi-VN")}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-400">Đơn vị sẵn sàng xuất giao</p>
          </div>
        </section>

        {/* Smart Filter & Toolbar */}
        <section className="flex flex-col gap-3 rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-soft lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-1 flex-wrap items-center gap-2.5">
            <div className="relative min-w-[220px] flex-1 sm:max-w-xs">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder="Tìm tên sản phẩm, thương hiệu..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2 pl-9 pr-3 text-sm outline-none transition focus:border-slate-900 focus:bg-white"
              />
            </div>

            <select
              value={categoryFilter}
              onChange={(e) => {
                setCategoryFilter(e.target.value);
                setPage(0);
              }}
              className="rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs font-medium text-slate-700 outline-none transition focus:border-slate-900 focus:bg-white"
            >
              <option value="">Tất cả danh mục</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>

            <div className="flex items-center rounded-xl bg-slate-100/90 p-1">
              {STATUS_TABS.map((tab) => {
                const active = statusFilter === tab.value;
                return (
                  <button
                    key={tab.label}
                    type="button"
                    onClick={() => {
                      setStatusFilter(tab.value);
                      setPage(0);
                    }}
                    className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                      active
                        ? "bg-white text-slate-900 shadow-sm"
                        : "text-slate-500 hover:text-slate-800"
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 lg:justify-end">
            <span className="text-xs text-slate-400">{totalElements} kết quả</span>
            <div className="flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 p-1">
              <button
                type="button"
                onClick={() => setViewMode("table")}
                className={`rounded-lg p-1.5 transition ${
                  viewMode === "table"
                    ? "bg-white text-slate-900 shadow-sm"
                    : "text-slate-400 hover:text-slate-700"
                }`}
                title="Dạng bảng"
              >
                <List className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode("grid")}
                className={`rounded-lg p-1.5 transition ${
                  viewMode === "grid"
                    ? "bg-white text-slate-900 shadow-sm"
                    : "text-slate-400 hover:text-slate-700"
                }`}
                title="Dạng lưới"
              >
                <LayoutGrid className="h-4 w-4" />
              </button>
            </div>
            <button
              type="button"
              onClick={() => loadData()}
              className="rounded-xl border border-slate-200 bg-white p-2 text-slate-500 transition hover:bg-slate-50 hover:text-slate-900"
              title="Làm mới"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            </button>
          </div>
        </section>

        {/* Error state */}
        {apiError && (
          <div className="flex items-center justify-between rounded-2xl border border-rose-200 bg-rose-50 px-5 py-4 text-sm text-rose-800">
            <span>{apiError}</span>
            <button
              type="button"
              onClick={() => loadData()}
              className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700"
            >
              Thử lại
            </button>
          </div>
        )}

        {/* Content: Table or Grid */}
        {loading ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((item) => (
              <div
                key={item}
                className="h-44 animate-pulse rounded-2xl border border-slate-200/70 bg-white p-5"
              />
            ))}
          </div>
        ) : products.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
              <Package className="h-6 w-6" />
            </div>
            <h3 className="mt-4 text-base font-semibold text-slate-900">Chưa có sản phẩm phù hợp</h3>
            <p className="mt-1 max-w-sm text-xs text-slate-500">
              Thử thay đổi bộ lọc tìm kiếm hoặc tạo sản phẩm đầu tiên để bắt đầu kinh doanh.
            </p>
            <button
              type="button"
              onClick={() =>
                requireAdminOrRun(() => {
                  setEditingProduct(null);
                  setProductDrawerOpen(true);
                })
              }
              className="mt-5 inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
            >
              <Plus className="h-4 w-4" />
              Tạo sản phẩm mới
            </button>
          </div>
        ) : viewMode === "table" ? (
          <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-soft">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    <th className="px-5 py-3.5">Sản phẩm</th>
                    <th className="px-4 py-3.5">Danh mục</th>
                    <th className="px-4 py-3.5">Giá bán</th>
                    <th className="px-4 py-3.5">Tồn kho</th>
                    <th className="px-4 py-3.5">Trạng thái</th>
                    <th className="px-5 py-3.5 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {products.map((product) => {
                    const lowStock = product.totalAvailableStock <= 10;
                    const meta = STATUS_META[product.status];
                    return (
                      <tr key={product.id} className="group transition hover:bg-slate-50/70">
                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-3.5">
                            <div className="h-12 w-12 shrink-0 overflow-hidden rounded-xl border border-slate-200/80 bg-slate-100">
                              {product.thumbnailUrl ? (
                                <img
                                  src={product.thumbnailUrl}
                                  alt={product.name}
                                  className="h-full w-full object-cover"
                                />
                              ) : (
                                <div className="flex h-full w-full items-center justify-center text-slate-300">
                                  <Package className="h-5 w-5" />
                                </div>
                              )}
                            </div>
                            <div className="min-w-0">
                              <p className="truncate font-semibold text-slate-900">{product.name}</p>
                              <p className="truncate text-xs text-slate-500">
                                {product.brand ? `${product.brand} · ` : ""}
                                {product.variants.length} phân loại
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3.5">
                          <span className="inline-flex rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700">
                            {product.categoryName}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 font-semibold text-slate-900">
                          {formatPriceRange(product.minPrice, product.maxPrice)}
                        </td>
                        <td className="px-4 py-3.5">
                          <button
                            type="button"
                            onClick={() => setInventoryProduct(product)}
                            className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-semibold transition hover:bg-slate-100"
                            title="Bấm để điều chỉnh tồn kho"
                          >
                            <span
                              className={`h-2 w-2 rounded-full ${
                                lowStock ? "bg-amber-500" : "bg-emerald-500"
                              }`}
                            />
                            <span className={lowStock ? "text-amber-700" : "text-slate-800"}>
                              {product.totalAvailableStock}
                            </span>
                            <span className="font-normal text-slate-400">
                              / {product.totalStock}
                            </span>
                          </button>
                        </td>
                        <td className="px-4 py-3.5">
                          <select
                            value={product.status}
                            onChange={(e) =>
                              handleQuickStatusChange(product, e.target.value as ProductStatus)
                            }
                            className={`cursor-pointer rounded-full px-2.5 py-1 text-xs font-semibold ring-1 outline-none ${meta.badge}`}
                          >
                            <option value="ACTIVE">Đang bán</option>
                            <option value="DRAFT">Bản nháp</option>
                            <option value="INACTIVE">Tạm ẩn</option>
                            <option value="ARCHIVED">Lưu trữ</option>
                          </select>
                        </td>
                        <td className="px-5 py-3.5">
                          <div className="flex items-center justify-end gap-1">
                            <button
                              type="button"
                              onClick={() => setInventoryProduct(product)}
                              className="rounded-lg p-2 text-slate-500 transition hover:bg-emerald-50 hover:text-emerald-700"
                              title="Điều chỉnh kho"
                            >
                              <Boxes className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                requireAdminOrRun(() => {
                                  setEditingProduct(product);
                                  setProductDrawerOpen(true);
                                })
                              }
                              className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
                              title="Chỉnh sửa"
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteProduct(product)}
                              className="rounded-lg p-2 text-slate-500 transition hover:bg-rose-50 hover:text-rose-600"
                              title="Xóa"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        ) : (
          <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {products.map((product) => {
              const meta = STATUS_META[product.status];
              return (
                <article
                  key={product.id}
                  className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-soft transition hover:-translate-y-0.5 hover:border-slate-300"
                >
                  <div className="relative aspect-[16/10] w-full overflow-hidden bg-slate-100">
                    {product.thumbnailUrl ? (
                      <img
                        src={product.thumbnailUrl}
                        alt={product.name}
                        className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-slate-300">
                        <Package className="h-10 w-10" />
                      </div>
                    )}
                    <span
                      className={`absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 backdrop-blur-sm ${meta.badge}`}
                    >
                      <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} />
                      {meta.label}
                    </span>
                  </div>

                  <div className="flex flex-1 flex-col p-4">
                    <div className="flex items-center justify-between text-[11px] text-slate-500">
                      <span>{product.categoryName}</span>
                      <span>{product.variants.length} SKU</span>
                    </div>
                    <h3 className="mt-1 line-clamp-1 text-sm font-bold text-slate-900">
                      {product.name}
                    </h3>
                    <p className="mt-1 line-clamp-2 flex-1 text-xs text-slate-500">
                      {product.shortDescription || "Chưa có mô tả ngắn"}
                    </p>

                    <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                      <div>
                        <p className="text-sm font-bold text-slate-900">
                          {formatPriceRange(product.minPrice, product.maxPrice)}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          Kho: {product.totalAvailableStock} khả dụng
                        </p>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setInventoryProduct(product)}
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-emerald-50 hover:text-emerald-700"
                          title="Kho"
                        >
                          <Boxes className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            requireAdminOrRun(() => {
                              setEditingProduct(product);
                              setProductDrawerOpen(true);
                            })
                          }
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                          title="Sửa"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteProduct(product)}
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                          title="Xóa"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </section>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between pt-2 text-xs text-slate-500">
            <span>
              Trang {page + 1} / {totalPages}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={page === 0}
                onClick={() => setPage((p) => Math.max(0, p - 1))}
                className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-40"
              >
                Trang trước
              </button>
              <button
                type="button"
                disabled={page + 1 >= totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-40"
              >
                Trang sau
              </button>
            </div>
          </div>
        )}
      </main>

      {/* Drawers & Modals */}
      <ProductDrawer
        open={productDrawerOpen}
        editingProduct={editingProduct}
        categories={categories}
        accessToken={session?.accessToken ?? null}
        onRequireAuth={() => setAuthModalOpen(true)}
        onClose={() => setProductDrawerOpen(false)}
        onSaved={loadData}
        onNotify={notify}
      />

      <CategoryDrawer
        open={categoryDrawerOpen}
        categories={categories}
        accessToken={session?.accessToken ?? null}
        onRequireAuth={() => setAuthModalOpen(true)}
        onClose={() => setCategoryDrawerOpen(false)}
        onChanged={async () => {
          await loadCategories();
          await loadData();
        }}
        onNotify={notify}
      />

      <InventoryDrawer
        product={inventoryProduct}
        accessToken={session?.accessToken ?? null}
        onRequireAuth={() => setAuthModalOpen(true)}
        onClose={() => setInventoryProduct(null)}
        onAdjusted={loadData}
        onNotify={notify}
      />

      <AdminAuthModal
        open={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onSuccess={(nextSession) => {
          setSession(nextSession);
          notify(`Xin chào, ${nextSession.user.fullName}`);
        }}
      />

      {/* Toast Notification */}
      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-50 rounded-xl px-4 py-3 text-xs font-semibold text-white shadow-lg ${
            toast.tone === "error" ? "bg-rose-600" : "bg-slate-900"
          }`}
        >
          {toast.message}
        </div>
      )}
    </div>
  );
}
