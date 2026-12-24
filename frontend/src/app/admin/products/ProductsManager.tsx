"use client";

import { useCallback, useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowUpRight,
  Boxes,
  CheckCircle2,
  History,
  ImagePlus,
  Layers,
  LayoutGrid,
  List,
  Package,
  PackagePlus,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Star,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import {
  Alert,
  Badge,
  Breadcrumb,
  Button,
  EmptyState,
  Modal,
  Pagination,
  Skeleton,
  useToast,
} from "@/components/ui";
import { extractApiErrorMessage, getStoredAccessToken, getStoredUser } from "@/lib/auth";
import { formatCurrencyVND, formatNumberWithDots, stripNonDigits } from "@/lib/format";
import {
  adjustProductStock,
  adjustVariantStock,
  createProduct,
  deleteProduct,
  fetchCategories,
  fetchInventoryMovements,
  fetchProducts,
  fetchProductSummary,
  updateProduct,
  uploadProductImage,
} from "@/lib/product-api";
import type {
  CategoryResponse,
  InventoryMovementResponse,
  ProductImageRequest,
  ProductRequest,
  ProductResponse,
  ProductSummaryResponse,
  ProductVariantRequest,
} from "@/types/api";

interface ProductFormState {
  name: string;
  slug: string;
  sku: string;
  brand: string;
  categoryId: string;
  price: string;
  stockQuantity: string;
  weightGrams: string;
  imageUrl: string;
  shortDescription: string;
  description: string;
  active: boolean;
  variants: ProductVariantRequest[];
  images: ProductImageRequest[];
}

const EMPTY_FORM: ProductFormState = {
  name: "",
  slug: "",
  sku: "",
  brand: "",
  categoryId: "",
  price: "",
  stockQuantity: "0",
  weightGrams: "200",
  imageUrl: "",
  shortDescription: "",
  description: "",
  active: true,
  variants: [],
  images: [],
};

const PAGE_SIZE = 12;

function formatDateTime(iso: string) {
  return new Intl.DateTimeFormat("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}

export function ProductsManager() {
  const toast = useToast();
  const [products, setProducts] = useState<ProductResponse[]>([]);
  const [categories, setCategories] = useState<CategoryResponse[]>([]);
  const [summary, setSummary] = useState<ProductSummaryResponse>({
    totalProducts: 0,
    activeProducts: 0,
    inactiveProducts: 0,
    lowStockProducts: 0,
    totalStockQuantity: 0,
  });

  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);
  const [viewMode, setViewMode] = useState<"table" | "grid">("table");

  const [keywordInput, setKeywordInput] = useState("");
  const [appliedKeyword, setAppliedKeyword] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "inactive">("all");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);

  // Slide-over Product Drawer
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editing, setEditing] = useState<ProductResponse | null>(null);
  const [form, setForm] = useState<ProductFormState>(EMPTY_FORM);
  const [newImageUrl, setNewImageUrl] = useState("");
  const [uploadingImage, setUploadingImage] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Delete confirmation
  const [deleting, setDeleting] = useState<ProductResponse | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  // Slide-over Inventory Drawer
  const [stockTarget, setStockTarget] = useState<ProductResponse | null>(null);
  const [selectedVariantId, setSelectedVariantId] = useState<string>("");
  const [stockDirection, setStockDirection] = useState<"IN" | "OUT">("IN");
  const [stockAmount, setStockAmount] = useState("10");
  const [stockReason, setStockReason] = useState("");
  const [stockError, setStockError] = useState<string | null>(null);
  const [stockLoading, setStockLoading] = useState(false);
  const [movements, setMovements] = useState<InventoryMovementResponse[]>([]);
  const [movementsLoading, setMovementsLoading] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setPage(0);
      setAppliedKeyword(keywordInput.trim());
    }, 280);
    return () => window.clearTimeout(timer);
  }, [keywordInput]);

  const loadCategories = useCallback(async () => {
    try {
      const user = getStoredUser();
      const admin = user?.role === "ADMIN";
      setIsAdmin(admin);
      const token = getStoredAccessToken();
      const response = await fetchCategories(admin, token);
      setCategories(response.data ?? []);
    } catch {
      setCategories([]);
    }
  }, []);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const user = getStoredUser();
      const admin = user?.role === "ADMIN";
      const token = getStoredAccessToken();
      const activeParam =
        admin && statusFilter !== "all" ? statusFilter === "active" : undefined;

      const [productsRes, summaryRes] = await Promise.all([
        fetchProducts(
          {
            keyword: appliedKeyword || undefined,
            categoryId: categoryFilter || undefined,
            active: activeParam,
            page,
            size: PAGE_SIZE,
            sort: "createdAt,desc",
          },
          token
        ),
        fetchProductSummary().catch(() => null),
      ]);

      const data = productsRes.data;
      const items = data?.items ?? [];
      setProducts(items);
      setTotalPages(data?.totalPages ?? 0);
      setTotalElements(data?.totalElements ?? 0);
      if (summaryRes?.data) {
        setSummary(summaryRes.data);
      }

      setStockTarget((prev) => (prev ? items.find((p) => p.id === prev.id) ?? prev : null));
    } catch (err) {
      setError(extractApiErrorMessage(err, "Không thể tải danh sách sản phẩm từ backend"));
    } finally {
      setLoading(false);
    }
  }, [appliedKeyword, categoryFilter, page, statusFilter]);

  useEffect(() => {
    void loadCategories();
  }, [loadCategories]);

  useEffect(() => {
    void loadProducts();
  }, [loadProducts]);

  const loadMovements = useCallback(async (productId: string) => {
    const token = getStoredAccessToken();
    if (!token) return;
    setMovementsLoading(true);
    try {
      const res = await fetchInventoryMovements(productId, token);
      setMovements(res.data?.items ?? []);
    } catch {
      setMovements([]);
    } finally {
      setMovementsLoading(false);
    }
  }, []);

  function openCreateDrawer() {
    setEditing(null);
    setForm({
      ...EMPTY_FORM,
      categoryId: categories.find((c) => c.active)?.id ?? categories[0]?.id ?? "",
    });
    setNewImageUrl("");
    setFormError(null);
    setDrawerOpen(true);
  }

  function openEditDrawer(product: ProductResponse) {
    setEditing(product);
    setForm({
      name: product.name,
      slug: product.slug,
      sku: product.sku,
      brand: product.brand ?? "",
      categoryId: product.categoryId,
      price: formatNumberWithDots(String(Math.trunc(Number(product.price)))),
      stockQuantity: String(product.stockQuantity),
      weightGrams: String(product.weightGrams ?? 200),
      imageUrl: product.imageUrl ?? "",
      shortDescription: product.shortDescription ?? "",
      description: product.description ?? "",
      active: product.active,
      variants: (product.variants ?? []).map((v) => ({
        id: v.id,
        sku: v.sku,
        name: v.name,
        attributes: v.attributes,
        price: v.price,
        compareAtPrice: v.compareAtPrice ?? null,
        stockQuantity: v.stockQuantity,
        weightGrams: v.weightGrams,
        active: v.active,
      })),
      images: (product.images ?? []).map((img) => ({
        id: img.id,
        imageUrl: img.imageUrl,
        altText: img.altText ?? "",
        primary: img.primary,
        sortOrder: img.sortOrder,
      })),
    });
    setNewImageUrl("");
    setFormError(null);
    setDrawerOpen(true);
  }

  function addVariantRow() {
    const baseSku = form.sku.trim().toUpperCase() || "SKU";
    const basePrice = Number(stripNonDigits(form.price)) || 0;
    setForm((prev) => ({
      ...prev,
      variants: [
        ...prev.variants,
        {
          sku: `${baseSku}-V${prev.variants.length + 1}`,
          name: `Phân loại ${prev.variants.length + 1}`,
          price: basePrice > 0 ? basePrice : 100000,
          compareAtPrice: null,
          stockQuantity: 10,
          weightGrams: Number(prev.weightGrams) || 200,
          active: true,
        },
      ],
    }));
  }

  function updateVariantRow<K extends keyof ProductVariantRequest>(
    index: number,
    key: K,
    value: ProductVariantRequest[K]
  ) {
    setForm((prev) => ({
      ...prev,
      variants: prev.variants.map((item, i) => (i === index ? { ...item, [key]: value } : item)),
    }));
  }

  function removeVariantRow(index: number) {
    setForm((prev) => ({
      ...prev,
      variants: prev.variants.filter((_, i) => i !== index),
    }));
  }

  function addGalleryImage() {
    const url = newImageUrl.trim();
    if (!url) {
      toast.push({ variant: "warning", title: "Vui lòng nhập URL ảnh hoặc chọn ảnh từ máy" });
      return;
    }
    setForm((prev) => {
      const nextImages: ProductImageRequest[] = [
        ...prev.images,
        {
          imageUrl: url,
          altText: prev.name || "Ảnh sản phẩm",
          primary: prev.images.length === 0,
          sortOrder: prev.images.length,
        },
      ];
      return {
        ...prev,
        imageUrl: prev.imageUrl || url,
        images: nextImages,
      };
    });
    setNewImageUrl("");
  }

  async function handleFileSelect(event: ChangeEvent<HTMLInputElement>) {
    const files = event.target.files;
    if (!files || files.length === 0) return;

    const token = getStoredAccessToken();
    setUploadingImage(true);
    setFormError(null);
    try {
      const uploadedUrls: string[] = [];
      for (const file of Array.from(files)) {
        const res = await uploadProductImage(file, token);
        if (res.data?.url) {
          uploadedUrls.push(res.data.url);
        }
      }
      if (uploadedUrls.length > 0) {
        setForm((prev) => {
          const nextImages: ProductImageRequest[] = [...prev.images];
          for (const url of uploadedUrls) {
            nextImages.push({
              imageUrl: url,
              altText: prev.name || "Ảnh sản phẩm",
              primary: nextImages.length === 0,
              sortOrder: nextImages.length,
            });
          }
          const primaryUrl = nextImages.find((img) => img.primary)?.imageUrl ?? uploadedUrls[0];
          return {
            ...prev,
            imageUrl: prev.imageUrl || primaryUrl,
            images: nextImages,
          };
        });
        toast.push({
          variant: "success",
          title: `Đã tải lên ${uploadedUrls.length} hình ảnh`,
        });
      }
    } catch (err) {
      setFormError(extractApiErrorMessage(err, "Không thể tải hình ảnh lên máy chủ"));
    } finally {
      setUploadingImage(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  }

  function setPrimaryGalleryImage(index: number) {
    setForm((prev) => {
      const nextImages = prev.images.map((img, i) => ({ ...img, primary: i === index }));
      return {
        ...prev,
        imageUrl: nextImages[index]?.imageUrl ?? prev.imageUrl,
        images: nextImages,
      };
    });
  }

  function removeGalleryImage(index: number) {
    setForm((prev) => {
      const next = prev.images.filter((_, i) => i !== index);
      if (next.length > 0 && !next.some((img) => img.primary)) {
        next[0] = { ...next[0], primary: true };
      }
      const nextPrimary = next.find((img) => img.primary)?.imageUrl ?? "";
      return { ...prev, imageUrl: nextPrimary, images: next };
    });
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setFormError(null);

    const rawPrice = stripNonDigits(form.price);
    const parsedPrice = rawPrice ? Number(rawPrice) : NaN;
    const parsedStock = form.stockQuantity.trim() ? Number(form.stockQuantity) : 0;
    const parsedWeight = form.weightGrams.trim() ? Number(form.weightGrams) : 200;

    if (Number.isNaN(parsedPrice) || parsedPrice <= 0) {
      setFormError("Giá sản phẩm phải lớn hơn 0");
      setSubmitting(false);
      return;
    }
    if (Number.isNaN(parsedStock) || parsedStock < 0) {
      setFormError("Số lượng tồn kho không được âm");
      setSubmitting(false);
      return;
    }
    if (!form.categoryId) {
      setFormError("Vui lòng chọn danh mục sản phẩm");
      setSubmitting(false);
      return;
    }

    const payload: ProductRequest = {
      name: form.name.trim(),
      slug: form.slug.trim() || undefined,
      sku: form.sku.trim().toUpperCase(),
      brand: form.brand.trim() || undefined,
      shortDescription: form.shortDescription.trim() || undefined,
      description: form.description.trim() || undefined,
      categoryId: form.categoryId,
      price: parsedPrice,
      stockQuantity: parsedStock,
      weightGrams: parsedWeight > 0 ? parsedWeight : 200,
      imageUrl: form.imageUrl.trim() || undefined,
      active: form.active,
      variants: form.variants.map((v) => ({
        ...v,
        sku: v.sku.trim().toUpperCase(),
        name: v.name.trim(),
        price: Number(v.price) || parsedPrice,
        stockQuantity: Number(v.stockQuantity) || 0,
        weightGrams: Number(v.weightGrams) || parsedWeight,
      })),
      images: form.images.map((img, i) => ({
        ...img,
        sortOrder: i,
      })),
    };

    try {
      const token = getStoredAccessToken();
      if (editing) {
        await updateProduct(editing.id, payload, token);
        toast.push({ variant: "success", title: "Đã cập nhật sản phẩm" });
      } else {
        await createProduct(payload, token);
        toast.push({ variant: "success", title: "Đã tạo sản phẩm mới" });
      }
      setDrawerOpen(false);
      await loadProducts();
    } catch (err) {
      setFormError(extractApiErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  function openInventoryDrawer(product: ProductResponse) {
    setStockTarget(product);
    setSelectedVariantId(product.variants && product.variants.length > 0 ? product.variants[0].id : "");
    setStockDirection("IN");
    setStockAmount("10");
    setStockReason("");
    setStockError(null);
    void loadMovements(product.id);
  }

  async function handleStockSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!stockTarget) return;
    const qty = Math.abs(Number(stockAmount));
    if (!qty || Number.isNaN(qty) || !Number.isInteger(qty)) {
      setStockError("Nhập số lượng nguyên dương hợp lệ.");
      return;
    }
    const delta = stockDirection === "IN" ? qty : -qty;

    setStockLoading(true);
    setStockError(null);
    try {
      const token = getStoredAccessToken();
      if (selectedVariantId) {
        await adjustVariantStock(
          selectedVariantId,
          { delta, reason: stockReason.trim() || undefined },
          token
        );
      } else {
        await adjustProductStock(
          stockTarget.id,
          { delta, reason: stockReason.trim() || undefined },
          token
        );
      }
      toast.push({
        variant: "success",
        title: "Cập nhật tồn kho thành công",
        description: `${delta > 0 ? `+${delta}` : delta} sản phẩm`,
      });
      setStockReason("");
      await Promise.all([loadProducts(), loadMovements(stockTarget.id)]);
    } catch (err) {
      setStockError(extractApiErrorMessage(err));
    } finally {
      setStockLoading(false);
    }
  }

  async function handleConfirmDelete() {
    if (!deleting) return;
    setDeleteLoading(true);
    try {
      const token = getStoredAccessToken();
      await deleteProduct(deleting.id, token);
      toast.push({
        variant: "warning",
        title: "Đã ẩn sản phẩm",
        description: `${deleting.name} (${deleting.sku})`,
      });
      setDeleting(null);
      await loadProducts();
    } catch (err) {
      toast.push({
        variant: "error",
        title: "Không thể ẩn sản phẩm",
        description: extractApiErrorMessage(err),
      });
    } finally {
      setDeleteLoading(false);
    }
  }

  const activeStockVariant = stockTarget?.variants?.find((v) => v.id === selectedVariantId);
  const currentTargetStock = activeStockVariant
    ? activeStockVariant.stockQuantity
    : (stockTarget?.stockQuantity ?? 0);
  const previewStockAfter =
    currentTargetStock + (stockDirection === "IN" ? 1 : -1) * (Math.abs(Number(stockAmount)) || 0);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="space-y-2">
        <Breadcrumb
          items={[
            { label: "Tổng quan", href: "/admin" },
            { label: "Sản phẩm" },
          ]}
        />
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-[-0.02em] text-ink">
              Quản lý sản phẩm
            </h1>
            <p className="mt-1 text-sm text-ink-secondary">
              Tập trung vào sản phẩm, biến thể SKU, hình ảnh và biến động tồn kho theo thời gian thực.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
              onClick={() => void loadProducts()}
            >
              Làm mới
            </Button>
            <Button
              size="sm"
              leftIcon={<Plus className="h-3.5 w-3.5" />}
              onClick={openCreateDrawer}
              disabled={!isAdmin}
            >
              Thêm sản phẩm
            </Button>
          </div>
        </div>
      </div>

      {/* Compact KPI Strip */}
      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-xl border border-border bg-surface p-4">
          <div className="flex items-center justify-between text-xs font-medium text-ink-muted">
            <span>Tổng sản phẩm</span>
            <Package className="h-4 w-4 text-ink-muted" />
          </div>
          <p className="mt-2 text-2xl font-bold tracking-tight text-ink">
            {summary.totalProducts}
          </p>
          <p className="mt-0.5 text-[11px] text-ink-muted">
            {summary.inactiveProducts} sản phẩm đang ẩn
          </p>
        </div>

        <div className="rounded-xl border border-border bg-surface p-4">
          <div className="flex items-center justify-between text-xs font-medium text-ink-muted">
            <span>Đang mở bán</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-2 text-2xl font-bold tracking-tight text-ink">
            {summary.activeProducts}
          </p>
          <p className="mt-0.5 text-[11px] text-emerald-700">Hiển thị trên gian hàng</p>
        </div>

        <div className="rounded-xl border border-border bg-surface p-4">
          <div className="flex items-center justify-between text-xs font-medium text-ink-muted">
            <span>Sắp hết hàng</span>
            <AlertTriangle className="h-4 w-4 text-amber-500" />
          </div>
          <p className="mt-2 text-2xl font-bold tracking-tight text-ink">
            {summary.lowStockProducts}
          </p>
          <p className="mt-0.5 text-[11px] text-amber-700">Tồn kho ≤ 10 đơn vị</p>
        </div>

        <div className="rounded-xl border border-border bg-surface p-4">
          <div className="flex items-center justify-between text-xs font-medium text-ink-muted">
            <span>Tổng tồn kho</span>
            <Boxes className="h-4 w-4 text-brand-600" />
          </div>
          <p className="mt-2 text-2xl font-bold tracking-tight text-ink">
            {summary.totalStockQuantity.toLocaleString("vi-VN")}
          </p>
          <p className="mt-0.5 text-[11px] text-ink-muted">Sẵn sàng xuất giao</p>
        </div>
      </section>

      {/* Focused Filter & View Bar */}
      <section className="flex flex-col gap-3 rounded-xl border border-border bg-surface p-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-1 flex-wrap items-center gap-2.5">
          <div className="relative min-w-[220px] flex-1 sm:max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
            <input
              type="text"
              value={keywordInput}
              onChange={(e) => setKeywordInput(e.target.value)}
              placeholder="Tìm tên sản phẩm, mã SKU..."
              className="w-full rounded-lg border border-border bg-canvas py-2 pl-9 pr-3 text-sm text-ink outline-none transition focus:border-brand-600 focus:bg-surface"
            />
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => {
              setCategoryFilter(e.target.value);
              setPage(0);
            }}
            className="rounded-lg border border-border bg-canvas px-3 py-2 text-xs font-medium text-ink outline-none transition focus:border-brand-600 focus:bg-surface"
          >
            <option value="">Tất cả danh mục</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.active ? cat.name : `${cat.name} (Ẩn)`}
              </option>
            ))}
          </select>

          {isAdmin && (
            <div className="flex items-center rounded-lg bg-surface-muted p-1">
              {(
                [
                  { value: "all", label: "Tất cả" },
                  { value: "active", label: "Đang bán" },
                  { value: "inactive", label: "Đã ẩn" },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.value}
                  type="button"
                  onClick={() => {
                    setStatusFilter(tab.value);
                    setPage(0);
                  }}
                  className={`rounded-md px-2.5 py-1 text-xs font-semibold transition ${
                    statusFilter === tab.value
                      ? "bg-surface text-ink shadow-xs"
                      : "text-ink-muted hover:text-ink"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="flex items-center justify-between gap-2.5 lg:justify-end">
          <span className="text-xs text-ink-muted">{totalElements} sản phẩm</span>
          <div className="flex items-center gap-1 rounded-lg border border-border bg-canvas p-1">
            <button
              type="button"
              onClick={() => setViewMode("table")}
              className={`rounded-md p-1.5 transition ${
                viewMode === "table" ? "bg-surface text-ink shadow-xs" : "text-ink-muted hover:text-ink"
              }`}
              title="Dạng bảng"
            >
              <List className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode("grid")}
              className={`rounded-md p-1.5 transition ${
                viewMode === "grid" ? "bg-surface text-ink shadow-xs" : "text-ink-muted hover:text-ink"
              }`}
              title="Dạng thẻ lưới"
            >
              <LayoutGrid className="h-4 w-4" />
            </button>
          </div>
        </div>
      </section>

      {error && (
        <Alert variant="danger" title="Lỗi tải dữ liệu">
          {error}
        </Alert>
      )}

      {/* Main Content */}
      {loading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-44 w-full rounded-xl" />
          ))}
        </div>
      ) : products.length === 0 ? (
        <EmptyState
          icon={<Package className="h-5 w-5" aria-hidden="true" />}
          title="Chưa có sản phẩm phù hợp"
          description="Thử điều chỉnh bộ lọc hoặc thêm sản phẩm mới vào danh mục."
          action={
            isAdmin ? (
              <Button size="sm" leftIcon={<Plus className="h-3.5 w-3.5" />} onClick={openCreateDrawer}>
                Thêm sản phẩm
              </Button>
            ) : undefined
          }
        />
      ) : viewMode === "table" ? (
        <div className="overflow-hidden rounded-xl border border-border bg-surface">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-border bg-canvas text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                  <th className="px-4 py-3">Sản phẩm</th>
                  <th className="px-4 py-3">Danh mục</th>
                  <th className="px-4 py-3 text-right">Giá bán</th>
                  <th className="px-4 py-3 text-right">Tồn kho</th>
                  <th className="px-4 py-3">Trạng thái</th>
                  {isAdmin && <th className="px-4 py-3 text-right">Thao tác</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {products.map((product) => {
                  const variantCount = product.variants?.length ?? 0;
                  return (
                    <tr key={product.id} className="transition hover:bg-canvas/70">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="h-11 w-11 shrink-0 overflow-hidden rounded-lg border border-border bg-surface-muted">
                            {product.imageUrl ? (
                              <img
                                src={product.imageUrl}
                                alt={product.name}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <div className="flex h-full w-full items-center justify-center text-ink-muted">
                                <Package className="h-4 w-4" />
                              </div>
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-ink">{product.name}</p>
                            <p className="truncate text-xs text-ink-muted">
                              <span className="font-mono text-brand-700">{product.sku}</span>
                              {product.brand ? ` · ${product.brand}` : ""}
                              {variantCount > 0 ? ` · ${variantCount} SKU` : ""}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs text-ink-secondary whitespace-nowrap">
                        {product.categoryName}
                      </td>
                      <td className="px-4 py-3 text-right font-semibold text-ink whitespace-nowrap">
                        {formatCurrencyVND(product.price)}
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => openInventoryDrawer(product)}
                          className="inline-flex items-center gap-1 rounded-md transition hover:opacity-80"
                          title="Mở điều chỉnh kho & lịch sử"
                        >
                          <Badge
                            variant={
                              product.stockQuantity === 0
                                ? "danger"
                                : product.stockQuantity <= 10
                                  ? "warning"
                                  : "neutral"
                            }
                          >
                            {product.stockQuantity}
                          </Badge>
                        </button>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <Badge variant={product.active ? "success" : "neutral"} dot>
                          {product.active ? "Đang bán" : "Đã ẩn"}
                        </Badge>
                      </td>
                      {isAdmin && (
                        <td className="px-4 py-3 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => openInventoryDrawer(product)}
                              className="rounded-lg p-1.5 text-ink-secondary transition hover:bg-emerald-50 hover:text-emerald-700"
                              title="Kho & Lịch sử"
                            >
                              <Boxes className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => openEditDrawer(product)}
                              className="rounded-lg p-1.5 text-ink-secondary transition hover:bg-surface-muted hover:text-ink"
                              title="Chỉnh sửa"
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                            {product.active && (
                              <button
                                type="button"
                                onClick={() => setDeleting(product)}
                                className="rounded-lg p-1.5 text-ink-secondary transition hover:bg-danger-bg hover:text-danger"
                                title="Ẩn sản phẩm"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            )}
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {products.map((product) => (
            <article
              key={product.id}
              className="group flex flex-col overflow-hidden rounded-xl border border-border bg-surface transition hover:-translate-y-0.5 hover:border-brand-300"
            >
              <div className="relative aspect-[16/10] w-full overflow-hidden bg-surface-muted">
                {product.imageUrl ? (
                  <img
                    src={product.imageUrl}
                    alt={product.name}
                    className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-ink-muted">
                    <Package className="h-8 w-8" />
                  </div>
                )}
                <div className="absolute left-3 top-3">
                  <Badge variant={product.active ? "success" : "neutral"} dot>
                    {product.active ? "Đang bán" : "Đã ẩn"}
                  </Badge>
                </div>
              </div>

              <div className="flex flex-1 flex-col p-4">
                <div className="flex items-center justify-between text-[11px] text-ink-muted">
                  <span>{product.categoryName}</span>
                  <span className="font-mono text-brand-700">{product.sku}</span>
                </div>
                <h3 className="mt-1 line-clamp-1 text-sm font-bold text-ink">{product.name}</h3>
                <p className="mt-1 line-clamp-2 flex-1 text-xs text-ink-secondary">
                  {product.shortDescription || product.description || "Chưa có mô tả"}
                </p>

                <div className="mt-4 flex items-center justify-between border-t border-border pt-3">
                  <div>
                    <p className="text-sm font-bold text-ink">{formatCurrencyVND(product.price)}</p>
                    <p className="text-[11px] text-ink-muted">
                      Kho: {product.stockQuantity} · {product.variants?.length ?? 0} biến thể
                    </p>
                  </div>
                  {isAdmin && (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openInventoryDrawer(product)}
                        className="rounded-lg p-1.5 text-ink-secondary hover:bg-emerald-50 hover:text-emerald-700"
                        title="Kho"
                      >
                        <Boxes className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditDrawer(product)}
                        className="rounded-lg p-1.5 text-ink-secondary hover:bg-surface-muted hover:text-ink"
                        title="Sửa"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {totalPages > 1 && (
        <Pagination
          page={page}
          totalPages={totalPages}
          totalElements={totalElements}
          onPageChange={setPage}
        />
      )}

      {/* Slide-over Product Create/Edit Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/35 backdrop-blur-[2px]">
          <form
            onSubmit={handleSubmit}
            className="flex h-full w-full max-w-2xl flex-col bg-surface shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-border px-6 py-4">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-700 text-white">
                  <PackagePlus className="h-4 w-4" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-ink">
                    {editing ? "Chỉnh sửa sản phẩm" : "Tạo sản phẩm mới"}
                  </h2>
                  <p className="text-xs text-ink-muted">
                    Quản lý thông tin chính, biến thể SKU và thư viện hình ảnh
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="rounded-lg p-1.5 text-ink-muted hover:bg-surface-muted hover:text-ink"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 space-y-6 overflow-y-auto p-6">
              {formError && <Alert variant="danger">{formError}</Alert>}

              {/* Block 1: Core info */}
              <section className="space-y-3.5">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                  1. Thông tin cốt lõi
                </h3>
                <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <label className="mb-1 block text-xs font-medium text-ink-secondary">
                      Tên sản phẩm *
                    </label>
                    <input
                      type="text"
                      required
                      value={form.name}
                      onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                      placeholder="VD: Tai nghe chống ồn Studio ANC Pro"
                      className="w-full rounded-lg border border-border bg-canvas px-3 py-2 text-sm text-ink outline-none focus:border-brand-600 focus:bg-surface"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-medium text-ink-secondary">
                      Mã SKU chính *
                    </label>
                    <input
                      type="text"
                      required
                      value={form.sku}
                      onChange={(e) => setForm((p) => ({ ...p, sku: e.target.value.toUpperCase() }))}
                      placeholder="SL-ANC-PRO"
                      className="w-full rounded-lg border border-border bg-canvas px-3 py-2 font-mono text-sm uppercase text-ink outline-none focus:border-brand-600 focus:bg-surface"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-medium text-ink-secondary">
                      Danh mục *
                    </label>
                    <select
                      required
                      value={form.categoryId}
                      onChange={(e) => setForm((p) => ({ ...p, categoryId: e.target.value }))}
                      className="w-full rounded-lg border border-border bg-canvas px-3 py-2 text-sm text-ink outline-none focus:border-brand-600 focus:bg-surface"
                    >
                      <option value="" disabled>
                        Chọn danh mục...
                      </option>
                      {categories.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.active ? c.name : `${c.name} (Đã ẩn)`}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-medium text-ink-secondary">
                      Giá bán (VNĐ) *
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      required
                      value={form.price}
                      onChange={(e) =>
                        setForm((p) => ({ ...p, price: formatNumberWithDots(e.target.value) }))
                      }
                      placeholder="2.490.000"
                      className="w-full rounded-lg border border-border bg-canvas px-3 py-2 text-sm font-semibold text-ink outline-none focus:border-brand-600 focus:bg-surface"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="mb-1 block text-xs font-medium text-ink-secondary">
                        Tồn kho
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={form.stockQuantity}
                        onChange={(e) => setForm((p) => ({ ...p, stockQuantity: e.target.value }))}
                        className="w-full rounded-lg border border-border bg-canvas px-3 py-2 text-sm text-ink outline-none focus:border-brand-600 focus:bg-surface"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-ink-secondary">
                        Nặng (gram)
                      </label>
                      <input
                        type="number"
                        min={1}
                        value={form.weightGrams}
                        onChange={(e) => setForm((p) => ({ ...p, weightGrams: e.target.value }))}
                        className="w-full rounded-lg border border-border bg-canvas px-3 py-2 text-sm text-ink outline-none focus:border-brand-600 focus:bg-surface"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-medium text-ink-secondary">
                      Thương hiệu
                    </label>
                    <input
                      type="text"
                      value={form.brand}
                      onChange={(e) => setForm((p) => ({ ...p, brand: e.target.value }))}
                      placeholder="VD: SonicLab, KeyFlow..."
                      className="w-full rounded-lg border border-border bg-canvas px-3 py-2 text-sm text-ink outline-none focus:border-brand-600 focus:bg-surface"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-medium text-ink-secondary">
                      Slug (để trống tự sinh)
                    </label>
                    <input
                      type="text"
                      value={form.slug}
                      onChange={(e) => setForm((p) => ({ ...p, slug: e.target.value }))}
                      placeholder="tai-nghe-chong-on"
                      className="w-full rounded-lg border border-border bg-canvas px-3 py-2 text-sm text-ink outline-none focus:border-brand-600 focus:bg-surface"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="mb-1 block text-xs font-medium text-ink-secondary">
                      Mô tả ngắn
                    </label>
                    <input
                      type="text"
                      value={form.shortDescription}
                      onChange={(e) => setForm((p) => ({ ...p, shortDescription: e.target.value }))}
                      placeholder="1 câu tóm tắt nổi bật nhất của sản phẩm"
                      className="w-full rounded-lg border border-border bg-canvas px-3 py-2 text-sm text-ink outline-none focus:border-brand-600 focus:bg-surface"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="mb-1 block text-xs font-medium text-ink-secondary">
                      Mô tả chi tiết
                    </label>
                    <textarea
                      rows={3}
                      value={form.description}
                      onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                      placeholder="Thông số kỹ thuật, chính sách bảo hành..."
                      className="w-full rounded-lg border border-border bg-canvas px-3 py-2 text-sm text-ink outline-none focus:border-brand-600 focus:bg-surface"
                    />
                  </div>
                </div>

                <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-ink">
                  <input
                    type="checkbox"
                    checked={form.active}
                    onChange={(e) => setForm((p) => ({ ...p, active: e.target.checked }))}
                    className="h-4 w-4 rounded border-border accent-brand-700"
                  />
                  Hiển thị và mở bán sản phẩm này ngay
                </label>
              </section>

              {/* Block 2: Variants / SKUs */}
              <section className="space-y-3 border-t border-border pt-5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Layers className="h-4 w-4 text-brand-600" />
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                      2. Biến thể SKU ({form.variants.length})
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={addVariantRow}
                    className="inline-flex items-center gap-1 rounded-lg bg-surface-muted px-2.5 py-1.5 text-xs font-semibold text-ink transition hover:bg-border"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Thêm biến thể
                  </button>
                </div>

                {form.variants.length === 0 ? (
                  <p className="rounded-lg border border-dashed border-border p-3.5 text-xs text-ink-muted">
                    Sản phẩm đơn (chưa chia biến thể). Bấm <strong>Thêm biến thể</strong> nếu có nhiều màu sắc/kích cỡ — tổng tồn kho và giá thấp nhất sẽ tự động đồng bộ.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {form.variants.map((v, index) => (
                      <div
                        key={v.id ?? `variant-${index}`}
                        className="rounded-xl border border-border bg-canvas p-3.5"
                      >
                        <div className="mb-2.5 flex items-center justify-between">
                          <span className="text-xs font-semibold text-ink-secondary">
                            Biến thể #{index + 1}
                          </span>
                          <button
                            type="button"
                            onClick={() => removeVariantRow(index)}
                            className="inline-flex items-center gap-1 text-xs text-danger hover:underline"
                          >
                            <Trash2 className="h-3 w-3" />
                            Xóa
                          </button>
                        </div>
                        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5">
                          <input
                            type="text"
                            required
                            value={v.name}
                            onChange={(e) => updateVariantRow(index, "name", e.target.value)}
                            placeholder="Tên (VD: Đen - L)"
                            className="col-span-2 rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs outline-none focus:border-brand-600"
                          />
                          <input
                            type="text"
                            required
                            value={v.sku}
                            onChange={(e) =>
                              updateVariantRow(index, "sku", e.target.value.toUpperCase())
                            }
                            placeholder="SKU"
                            className="rounded-lg border border-border bg-surface px-2.5 py-1.5 font-mono text-xs uppercase outline-none focus:border-brand-600"
                          />
                          <input
                            type="number"
                            min={0}
                            required
                            value={v.price}
                            onChange={(e) => updateVariantRow(index, "price", Number(e.target.value))}
                            placeholder="Giá (VND)"
                            className="rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs outline-none focus:border-brand-600"
                          />
                          <input
                            type="number"
                            min={0}
                            required
                            value={v.stockQuantity}
                            onChange={(e) =>
                              updateVariantRow(index, "stockQuantity", Number(e.target.value))
                            }
                            placeholder="Tồn kho"
                            className="rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs outline-none focus:border-brand-600"
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              {/* Block 3: Image Gallery */}
              <section className="space-y-3 border-t border-border pt-5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <ImagePlus className="h-4 w-4 text-brand-600" />
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                      3. Hình ảnh sản phẩm
                    </h3>
                  </div>

                  <div>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/gif"
                      multiple
                      onChange={(e) => void handleFileSelect(e)}
                      className="hidden"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      loading={uploadingImage}
                      leftIcon={<Upload className="h-3.5 w-3.5" />}
                      onClick={() => fileInputRef.current?.click()}
                    >
                      Chọn ảnh từ máy
                    </Button>
                  </div>
                </div>

                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newImageUrl}
                    onChange={(e) => setNewImageUrl(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        addGalleryImage();
                      }
                    }}
                    placeholder="Hoặc dán URL hình ảnh (https://...) rồi bấm Thêm URL"
                    className="flex-1 rounded-lg border border-border bg-canvas px-3 py-2 text-xs text-ink outline-none focus:border-brand-600 focus:bg-surface"
                  />
                  <Button type="button" variant="outline" size="sm" onClick={addGalleryImage}>
                    Thêm URL
                  </Button>
                </div>

                {form.images.length > 0 && (
                  <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4">
                    {form.images.map((img, index) => (
                      <div
                        key={`${img.imageUrl}-${index}`}
                        className={`relative aspect-square overflow-hidden rounded-lg border ${
                          img.primary ? "border-brand-600 ring-2 ring-brand-600/20" : "border-border"
                        }`}
                      >
                        <img
                          src={img.imageUrl}
                          alt={img.altText || "Preview"}
                          className="h-full w-full object-cover"
                        />
                        <div className="absolute inset-x-0 bottom-0 flex items-center justify-between bg-gradient-to-t from-slate-950/75 to-transparent p-1.5">
                          <button
                            type="button"
                            onClick={() => setPrimaryGalleryImage(index)}
                            className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                              img.primary ? "bg-amber-400 text-slate-950" : "bg-white/20 text-white"
                            }`}
                          >
                            <Star className="h-2.5 w-2.5" />
                            {img.primary ? "Chính" : "Chọn"}
                          </button>
                          <button
                            type="button"
                            onClick={() => removeGalleryImage(index)}
                            className="rounded bg-white/20 p-1 text-white hover:bg-danger"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>

            <div className="flex items-center justify-end gap-2 border-t border-border bg-canvas px-6 py-4">
              <Button type="button" variant="outline" onClick={() => setDrawerOpen(false)}>
                Hủy
              </Button>
              <Button type="submit" loading={submitting}>
                {editing ? "Lưu thay đổi" : "Tạo sản phẩm"}
              </Button>
            </div>
          </form>
        </div>
      )}

      {/* Slide-over Inventory Drawer */}
      {stockTarget && (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/35 backdrop-blur-[2px]">
          <div className="flex h-full w-full max-w-lg flex-col bg-surface shadow-2xl">
            <div className="flex items-center justify-between border-b border-border px-6 py-4">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
                  <Boxes className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <h2 className="truncate text-base font-bold text-ink">Điều chỉnh tồn kho</h2>
                  <p className="truncate text-xs text-ink-muted">{stockTarget.name}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setStockTarget(null)}
                className="rounded-lg p-1.5 text-ink-muted hover:bg-surface-muted hover:text-ink"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto p-6">
              {stockTarget.variants && stockTarget.variants.length > 0 && (
                <div className="space-y-2">
                  <span className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                    Chọn biến thể SKU
                  </span>
                  <div className="space-y-2">
                    {stockTarget.variants.map((v) => {
                      const active = v.id === selectedVariantId;
                      return (
                        <button
                          key={v.id}
                          type="button"
                          onClick={() => setSelectedVariantId(v.id)}
                          className={`flex w-full items-center justify-between rounded-lg border px-3.5 py-2.5 text-left transition ${
                            active
                              ? "border-brand-700 bg-brand-700 text-white"
                              : "border-border bg-surface text-ink hover:border-brand-300"
                          }`}
                        >
                          <div>
                            <p className="text-sm font-semibold">{v.name}</p>
                            <p className={`font-mono text-xs ${active ? "text-white/80" : "text-ink-muted"}`}>
                              {v.sku}
                            </p>
                          </div>
                          <span className="text-sm font-bold">{v.stockQuantity} tồn</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <form onSubmit={handleStockSubmit} className="space-y-3.5 rounded-xl border border-border bg-canvas p-4">
                {stockError && <Alert variant="danger">{stockError}</Alert>}

                <div className="grid grid-cols-2 gap-1.5 rounded-lg bg-surface-muted p-1">
                  <button
                    type="button"
                    onClick={() => setStockDirection("IN")}
                    className={`flex items-center justify-center gap-1.5 rounded-md py-1.5 text-xs font-semibold transition ${
                      stockDirection === "IN" ? "bg-surface text-emerald-700 shadow-xs" : "text-ink-muted"
                    }`}
                  >
                    <ArrowDownLeft className="h-3.5 w-3.5" />
                    Nhập kho (+)
                  </button>
                  <button
                    type="button"
                    onClick={() => setStockDirection("OUT")}
                    className={`flex items-center justify-center gap-1.5 rounded-md py-1.5 text-xs font-semibold transition ${
                      stockDirection === "OUT" ? "bg-surface text-danger shadow-xs" : "text-ink-muted"
                    }`}
                  >
                    <ArrowUpRight className="h-3.5 w-3.5" />
                    Xuất / Giảm (-)
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-ink-secondary">Số lượng</label>
                    <input
                      type="number"
                      min={1}
                      required
                      value={stockAmount}
                      onChange={(e) => setStockAmount(e.target.value)}
                      className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm font-bold text-ink outline-none focus:border-brand-600"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-ink-secondary">
                      Sau điều chỉnh
                    </label>
                    <div className="flex h-[38px] items-center rounded-lg border border-border bg-surface-muted px-3 text-sm font-bold text-ink">
                      {previewStockAfter}
                    </div>
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-ink-secondary">Ghi chú</label>
                  <input
                    type="text"
                    value={stockReason}
                    onChange={(e) => setStockReason(e.target.value)}
                    placeholder="VD: Nhập lô mới, kiểm kê kho định kỳ..."
                    className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-xs text-ink outline-none focus:border-brand-600"
                  />
                </div>

                <Button type="submit" fullWidth loading={stockLoading}>
                  Xác nhận cập nhật kho
                </Button>
              </form>

              <div className="space-y-2.5">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-ink-muted">
                  <History className="h-3.5 w-3.5" />
                  Lịch sử biến động kho
                </div>

                {movementsLoading ? (
                  <Skeleton className="h-16 w-full rounded-lg" />
                ) : movements.length === 0 ? (
                  <p className="rounded-lg border border-dashed border-border p-4 text-center text-xs text-ink-muted">
                    Chưa có nhật ký biến động tồn kho.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {movements.map((m) => (
                      <div
                        key={m.id}
                        className="flex items-start justify-between rounded-lg border border-border bg-canvas px-3.5 py-2.5"
                      >
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-2">
                            <span className="rounded bg-surface px-1.5 py-0.5 font-mono text-[10px] font-semibold text-brand-700 ring-1 ring-border">
                              {m.movementType}
                            </span>
                            <span className="text-[11px] text-ink-muted">
                              {m.sku} · {formatDateTime(m.createdAt)}
                            </span>
                          </div>
                          <p className="text-xs text-ink-secondary">{m.note || "Cập nhật hệ thống"}</p>
                        </div>
                        <div className="text-right">
                          <span
                            className={`text-sm font-bold ${
                              m.quantityDelta > 0 ? "text-emerald-600" : "text-danger"
                            }`}
                          >
                            {m.quantityDelta > 0 ? `+${m.quantityDelta}` : m.quantityDelta}
                          </span>
                          <p className="text-[11px] text-ink-muted">Tồn: {m.stockAfter}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Soft Delete Modal */}
      <Modal
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        title="Xác nhận ẩn sản phẩm"
        description="Hệ thống chỉ ẩn mềm (active = false) để bảo toàn lịch sử đơn hàng."
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => setDeleting(null)}>
              Hủy
            </Button>
            <Button variant="danger" loading={deleteLoading} onClick={() => void handleConfirmDelete()}>
              Xác nhận ẩn
            </Button>
          </>
        }
      >
        <p className="text-sm text-ink-secondary leading-6">
          Bạn có chắc muốn ẩn sản phẩm{" "}
          <span className="font-semibold text-ink">{deleting?.name}</span> (
          <code className="text-xs font-medium text-brand-700">{deleting?.sku}</code>)?
        </p>
      </Modal>
    </div>
  );
}
