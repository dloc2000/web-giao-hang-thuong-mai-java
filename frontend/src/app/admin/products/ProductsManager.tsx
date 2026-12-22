"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Boxes, Package, Pencil, Plus, RefreshCw, Search, Trash2 } from "lucide-react";
import {
  Alert,
  Badge,
  Breadcrumb,
  Button,
  Card,
  CardContent,
  Checkbox,
  EmptyState,
  Input,
  Modal,
  Pagination,
  Select,
  Skeleton,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableHeader,
  TableRow,
  Textarea,
  useToast,
} from "@/components/ui";
import { extractApiErrorMessage, getStoredAccessToken, getStoredUser } from "@/lib/auth";
import { formatCurrencyVND, formatNumberWithDots, stripNonDigits } from "@/lib/format";
import {
  adjustProductStock,
  createProduct,
  deleteProduct,
  fetchCategories,
  fetchProducts,
  updateProduct,
} from "@/lib/product-api";
import type { CategoryResponse, ProductRequest, ProductResponse } from "@/types/api";

interface ProductFormState {
  name: string;
  slug: string;
  sku: string;
  categoryId: string;
  price: string;
  stockQuantity: string;
  imageUrl: string;
  description: string;
  active: boolean;
}

const EMPTY_FORM: ProductFormState = {
  name: "",
  slug: "",
  sku: "",
  categoryId: "",
  price: "",
  stockQuantity: "0",
  imageUrl: "",
  description: "",
  active: true,
};

const PAGE_SIZE = 10;

export function ProductsManager() {
  const toast = useToast();
  const [products, setProducts] = useState<ProductResponse[]>([]);
  const [categories, setCategories] = useState<CategoryResponse[]>([]);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);

  const [keywordInput, setKeywordInput] = useState("");
  const [appliedKeyword, setAppliedKeyword] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "inactive">("all");
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<ProductResponse | null>(null);
  const [form, setForm] = useState<ProductFormState>(EMPTY_FORM);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [deleting, setDeleting] = useState<ProductResponse | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const [stockTarget, setStockTarget] = useState<ProductResponse | null>(null);
  const [stockDelta, setStockDelta] = useState("");
  const [stockReason, setStockReason] = useState("");
  const [stockError, setStockError] = useState<string | null>(null);
  const [stockLoading, setStockLoading] = useState(false);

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
      const parsedMin = minPrice.trim() ? Number(minPrice) : undefined;
      const parsedMax = maxPrice.trim() ? Number(maxPrice) : undefined;
      const activeParam =
        admin && statusFilter !== "all" ? statusFilter === "active" : undefined;

      const response = await fetchProducts(
        {
          keyword: appliedKeyword || undefined,
          categoryId: categoryFilter || undefined,
          minPrice: typeof parsedMin === "number" && !Number.isNaN(parsedMin) ? parsedMin : undefined,
          maxPrice: typeof parsedMax === "number" && !Number.isNaN(parsedMax) ? parsedMax : undefined,
          active: activeParam,
          page,
          size: PAGE_SIZE,
          sort: "createdAt,desc",
        },
        token
      );
      const data = response.data;
      setProducts(data?.items ?? []);
      setTotalPages(data?.totalPages ?? 0);
      setTotalElements(data?.totalElements ?? 0);
    } catch (err) {
      setError(extractApiErrorMessage(err, "Không thể tải danh sách sản phẩm từ backend"));
    } finally {
      setLoading(false);
    }
  }, [appliedKeyword, categoryFilter, maxPrice, minPrice, page, statusFilter]);

  useEffect(() => {
    void loadCategories();
  }, [loadCategories]);

  useEffect(() => {
    void loadProducts();
  }, [loadProducts]);

  function handleSearchSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPage(0);
    setAppliedKeyword(keywordInput.trim());
  }

  function handleResetFilters() {
    setKeywordInput("");
    setAppliedKeyword("");
    setCategoryFilter("");
    setStatusFilter("all");
    setMinPrice("");
    setMaxPrice("");
    setPage(0);
  }

  function openCreateModal() {
    setEditing(null);
    setForm({
      ...EMPTY_FORM,
      categoryId: categories.find((c) => c.active)?.id ?? categories[0]?.id ?? "",
    });
    setFormError(null);
    setFormOpen(true);
  }

  function openEditModal(product: ProductResponse) {
    setEditing(product);
    setForm({
      name: product.name,
      slug: product.slug,
      sku: product.sku,
      categoryId: product.categoryId,
      price: formatNumberWithDots(String(Math.trunc(Number(product.price)))),
      stockQuantity: String(product.stockQuantity),
      imageUrl: product.imageUrl ?? "",
      description: product.description ?? "",
      active: product.active,
    });
    setFormError(null);
    setFormOpen(true);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setFormError(null);

    const rawPrice = stripNonDigits(form.price);
    const parsedPrice = rawPrice ? Number(rawPrice) : NaN;
    const parsedStock = form.stockQuantity.trim() ? Number(form.stockQuantity) : 0;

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
      categoryId: form.categoryId,
      price: parsedPrice,
      stockQuantity: parsedStock,
      imageUrl: form.imageUrl.trim() || undefined,
      description: form.description.trim() || undefined,
      active: form.active,
    };

    try {
      const token = getStoredAccessToken();
      if (editing) {
        await updateProduct(editing.id, payload, token);
        toast.push({ variant: "success", title: "Cập nhật sản phẩm thành công" });
      } else {
        await createProduct(payload, token);
        toast.push({ variant: "success", title: "Tạo sản phẩm thành công" });
      }
      setFormOpen(false);
      await loadProducts();
    } catch (err) {
      setFormError(extractApiErrorMessage(err));
    } finally {
      setSubmitting(false);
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

  function openStockModal(product: ProductResponse) {
    setStockTarget(product);
    setStockDelta("");
    setStockReason("");
    setStockError(null);
  }

  async function handleStockSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!stockTarget) return;
    const parsedDelta = Number(stockDelta);
    if (!stockDelta.trim() || Number.isNaN(parsedDelta) || !Number.isInteger(parsedDelta) || parsedDelta === 0) {
      setStockError("Nhập số nguyên khác 0 (dương để nhập kho, âm để xuất kho).");
      return;
    }

    setStockLoading(true);
    setStockError(null);
    try {
      const token = getStoredAccessToken();
      await adjustProductStock(
        stockTarget.id,
        { delta: parsedDelta, reason: stockReason.trim() || undefined },
        token
      );
      toast.push({
        variant: "success",
        title: "Cập nhật tồn kho thành công",
        description: `${stockTarget.sku}: ${parsedDelta > 0 ? `+${parsedDelta}` : parsedDelta}`,
      });
      setStockTarget(null);
      await loadProducts();
    } catch (err) {
      setStockError(extractApiErrorMessage(err));
    } finally {
      setStockLoading(false);
    }
  }

  const categoryOptions = categories.map((cat) => ({
    label: cat.active ? cat.name : `${cat.name} (Đã ẩn)`,
    value: cat.id,
  }));

  return (
    <div className="space-y-6">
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
                Kết nối API <code className="text-brand-700 font-medium">/api/v1/products</code>
                {!loading && totalElements > 0 && ` · ${totalElements.toLocaleString("vi-VN")} sản phẩm`}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
                onClick={() => void loadProducts()}
              >
                Tải lại
              </Button>
              <Button
                size="sm"
                leftIcon={<Plus className="h-3.5 w-3.5" />}
                onClick={openCreateModal}
                disabled={!isAdmin}
              >
                Thêm sản phẩm
              </Button>
            </div>
          </div>
        </div>

        {!isAdmin && (
          <Alert variant="info" title="Chế độ xem công khai">
            Bạn đang xem các sản phẩm đang hoạt động. Đăng nhập bằng tài khoản ADMIN ở góc phải trên để thêm, sửa, ẩn sản phẩm.
          </Alert>
        )}

        <Card>
          <CardContent className="py-4">
            <form onSubmit={handleSearchSubmit} className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6">
              <Input
                wrapperClassName="lg:col-span-2"
                placeholder="Tìm tên sản phẩm hoặc SKU..."
                leftIcon={<Search className="h-4 w-4" />}
                value={keywordInput}
                onChange={(e) => setKeywordInput(e.target.value)}
              />
              <Select
                value={categoryFilter}
                onChange={(e) => {
                  setCategoryFilter(e.target.value);
                  setPage(0);
                }}
                options={[
                  { label: "Tất cả danh mục", value: "" },
                  ...categoryOptions,
                ]}
              />
              <Input
                type="number"
                min={0}
                placeholder="Giá từ (VND)"
                value={minPrice}
                onChange={(e) => {
                  setMinPrice(e.target.value);
                  setPage(0);
                }}
              />
              <Input
                type="number"
                min={0}
                placeholder="Giá đến (VND)"
                value={maxPrice}
                onChange={(e) => {
                  setMaxPrice(e.target.value);
                  setPage(0);
                }}
              />
              <div className="flex items-center gap-2">
                <Button type="submit" fullWidth>
                  Lọc
                </Button>
                <Button type="button" variant="outline" onClick={handleResetFilters}>
                  Xóa
                </Button>
              </div>
              {isAdmin && (
                <div className="sm:col-span-2 lg:col-span-2">
                  <Select
                    label="Trạng thái hiển thị"
                    value={statusFilter}
                    onChange={(e) => {
                      setStatusFilter(e.target.value as "all" | "active" | "inactive");
                      setPage(0);
                    }}
                    options={[
                      { label: "Tất cả trạng thái", value: "all" },
                      { label: "Đang bán (active)", value: "active" },
                      { label: "Đã ẩn (inactive)", value: "inactive" },
                    ]}
                  />
                </div>
              )}
            </form>
          </CardContent>
        </Card>

        {error && (
          <Alert variant="danger" title="Lỗi tải dữ liệu">
            {error}
          </Alert>
        )}

        {loading ? (
          <Card>
            <CardContent className="space-y-3">
              <Skeleton className="h-8 w-full" />
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
            </CardContent>
          </Card>
        ) : products.length === 0 ? (
          <EmptyState
            icon={<Package className="h-5 w-5" aria-hidden="true" />}
            title="Không tìm thấy sản phẩm"
            description="Thử thay đổi bộ lọc tìm kiếm hoặc thêm sản phẩm mới vào cửa hàng."
            action={
              isAdmin ? (
                <Button size="sm" leftIcon={<Plus className="h-3.5 w-3.5" />} onClick={openCreateModal}>
                  Thêm sản phẩm
                </Button>
              ) : (
                <Button size="sm" variant="outline" onClick={handleResetFilters}>
                  Đặt lại bộ lọc
                </Button>
              )
            }
          />
        ) : (
          <>
            <TableContainer>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>SKU</TableHead>
                    <TableHead>Sản phẩm</TableHead>
                    <TableHead>Danh mục</TableHead>
                    <TableHead className="text-right">Đơn giá</TableHead>
                    <TableHead className="text-right">Tồn kho</TableHead>
                    <TableHead>Trạng thái</TableHead>
                    {isAdmin && <TableHead className="text-right">Thao tác</TableHead>}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {products.map((product) => (
                    <TableRow key={product.id}>
                      <TableCell className="text-xs font-medium text-brand-700 whitespace-nowrap">
                        {product.sku}
                      </TableCell>
                      <TableCell>
                        <div className="font-medium text-ink">{product.name}</div>
                        <div className="text-xs text-ink-muted">{product.slug}</div>
                      </TableCell>
                      <TableCell className="text-xs text-ink-secondary whitespace-nowrap">
                        {product.categoryName}
                      </TableCell>
                      <TableCell className="text-right font-medium whitespace-nowrap">
                        {formatCurrencyVND(product.price)}
                      </TableCell>
                      <TableCell className="text-right whitespace-nowrap">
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
                      </TableCell>
                      <TableCell>
                        <Badge variant={product.active ? "success" : "neutral"} dot>
                          {product.active ? "Đang bán" : "Đã ẩn"}
                        </Badge>
                      </TableCell>
                      {isAdmin && (
                        <TableCell className="text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            <Button
                              variant="ghost"
                              size="sm"
                              leftIcon={<Boxes className="h-3.5 w-3.5" />}
                              onClick={() => openStockModal(product)}
                            >
                              Kho
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              leftIcon={<Pencil className="h-3.5 w-3.5" />}
                              onClick={() => openEditModal(product)}
                            >
                              Sửa
                            </Button>
                            {product.active && (
                              <Button
                                variant="ghost"
                                size="sm"
                                className="text-danger hover:bg-danger-bg hover:text-danger"
                                leftIcon={<Trash2 className="h-3.5 w-3.5" />}
                                onClick={() => setDeleting(product)}
                              >
                                Ẩn
                              </Button>
                            )}
                          </div>
                        </TableCell>
                      )}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>

            <Pagination
              page={page}
              totalPages={totalPages}
              totalElements={totalElements}
              onPageChange={setPage}
            />
          </>
        )}

      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? "Chỉnh sửa sản phẩm" : "Thêm sản phẩm mới"}
        description="Slug tự động sinh từ tên nếu bỏ trống; SKU tự chuẩn hóa chữ in hoa."
        size="lg"
        footer={
          <>
            <Button variant="outline" onClick={() => setFormOpen(false)}>
              Hủy
            </Button>
            <Button type="submit" form="product-form" loading={submitting}>
              {editing ? "Lưu thay đổi" : "Tạo sản phẩm"}
            </Button>
          </>
        }
      >
        <form id="product-form" onSubmit={handleSubmit} className="space-y-4">
          {formError && <Alert variant="danger">{formError}</Alert>}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label="Tên sản phẩm"
              required
              placeholder="Ví dụ: Củ sạc nhanh GaN 65W"
              value={form.name}
              onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
            />
            <Input
              label="Mã SKU"
              required
              placeholder="CHG-65W"
              className="uppercase"
              value={form.sku}
              onChange={(e) => setForm((prev) => ({ ...prev, sku: e.target.value }))}
            />
            <Select
              label="Danh mục"
              required
              placeholder="Chọn danh mục sản phẩm"
              value={form.categoryId}
              onChange={(e) => setForm((prev) => ({ ...prev, categoryId: e.target.value }))}
              options={categoryOptions}
            />
            <Input
              label="Slug"
              placeholder="cu-sac-nhanh-gan-65w"
              value={form.slug}
              onChange={(e) => setForm((prev) => ({ ...prev, slug: e.target.value }))}
            />
            <Input
              label="Giá bán (VND)"
              type="text"
              inputMode="numeric"
              required
              placeholder="18.000.000"
              value={form.price}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, price: formatNumberWithDots(e.target.value) }))
              }
            />
            <Input
              label="Số lượng tồn kho"
              type="number"
              min={0}
              value={form.stockQuantity}
              onChange={(e) => setForm((prev) => ({ ...prev, stockQuantity: e.target.value }))}
            />
          </div>
          <Input
            label="Đường dẫn ảnh (URL)"
            type="url"
            placeholder="https://cdn.example.com/product.png"
            value={form.imageUrl}
            onChange={(e) => setForm((prev) => ({ ...prev, imageUrl: e.target.value }))}
          />
          <Textarea
            label="Mô tả sản phẩm"
            placeholder="Thông tin chi tiết, bảo hành, hướng dẫn sử dụng..."
            rows={3}
            value={form.description}
            onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))}
          />
          <Checkbox
            checked={form.active}
            onChange={(e) => setForm((prev) => ({ ...prev, active: e.target.checked }))}
            label="Đang bán (active)"
            description="Bỏ chọn để ẩn sản phẩm khỏi khách hàng."
          />
        </form>
      </Modal>

      <Modal
        open={Boolean(stockTarget)}
        onClose={() => setStockTarget(null)}
        title="Điều chỉnh tồn kho"
        description={
          stockTarget
            ? `${stockTarget.name} (${stockTarget.sku}) · Hiện còn ${stockTarget.stockQuantity}`
            : undefined
        }
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => setStockTarget(null)}>
              Hủy
            </Button>
            <Button type="submit" form="stock-adjust-form" loading={stockLoading}>
              Cập nhật kho
            </Button>
          </>
        }
      >
        <form id="stock-adjust-form" onSubmit={handleStockSubmit} className="space-y-4">
          {stockError && <Alert variant="danger">{stockError}</Alert>}
          <Input
            label="Số lượng thay đổi (delta)"
            type="number"
            required
            placeholder="Ví dụ: 10 hoặc -3"
            helperText={
              stockTarget && stockDelta.trim() && !Number.isNaN(Number(stockDelta))
                ? `Tồn kho sau cập nhật: ${stockTarget.stockQuantity + Number(stockDelta)}`
                : "Nhập số dương để nhập kho, số âm để xuất kho."
            }
            value={stockDelta}
            onChange={(e) => setStockDelta(e.target.value)}
          />
          <Textarea
            label="Lý do điều chỉnh"
            rows={2}
            placeholder="Ví dụ: Nhập hàng đợt 2, kiểm kê kho..."
            value={stockReason}
            onChange={(e) => setStockReason(e.target.value)}
          />
        </form>
      </Modal>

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
