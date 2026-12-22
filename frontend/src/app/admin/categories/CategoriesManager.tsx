"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { Pencil, Plus, RefreshCw, Search, Tags, Trash2 } from "lucide-react";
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
import { formatDateTimeVI } from "@/lib/format";
import {
  createCategory,
  deleteCategory,
  fetchCategories,
  updateCategory,
} from "@/lib/product-api";
import type { CategoryRequest, CategoryResponse } from "@/types/api";

interface CategoryFormState {
  name: string;
  slug: string;
  description: string;
  active: boolean;
}

const EMPTY_FORM: CategoryFormState = {
  name: "",
  slug: "",
  description: "",
  active: true,
};

export function CategoriesManager() {
  const toast = useToast();
  const [categories, setCategories] = useState<CategoryResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [keyword, setKeyword] = useState("");
  const [includeInactive, setIncludeInactive] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<CategoryResponse | null>(null);
  const [form, setForm] = useState<CategoryFormState>(EMPTY_FORM);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [deleting, setDeleting] = useState<CategoryResponse | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const loadCategories = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const user = getStoredUser();
      const admin = user?.role === "ADMIN";
      setIsAdmin(admin);
      const token = getStoredAccessToken();
      const response = await fetchCategories(includeInactive && admin, token);
      setCategories(response.data ?? []);
    } catch (err) {
      setError(extractApiErrorMessage(err, "Không thể tải danh sách danh mục từ backend"));
    } finally {
      setLoading(false);
    }
  }, [includeInactive]);

  useEffect(() => {
    void loadCategories();
  }, [loadCategories]);

  const filteredCategories = useMemo(() => {
    const term = keyword.trim().toLowerCase();
    if (!term) return categories;
    return categories.filter(
      (cat) =>
        cat.name.toLowerCase().includes(term) ||
        cat.slug.toLowerCase().includes(term) ||
        (cat.description?.toLowerCase().includes(term) ?? false)
    );
  }, [categories, keyword]);

  function openCreateModal() {
    setEditing(null);
    setForm(EMPTY_FORM);
    setFormError(null);
    setFormOpen(true);
  }

  function openEditModal(category: CategoryResponse) {
    setEditing(category);
    setForm({
      name: category.name,
      slug: category.slug,
      description: category.description ?? "",
      active: category.active,
    });
    setFormError(null);
    setFormOpen(true);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setFormError(null);

    const payload: CategoryRequest = {
      name: form.name.trim(),
      slug: form.slug.trim() || undefined,
      description: form.description.trim() || undefined,
      active: form.active,
    };

    try {
      const token = getStoredAccessToken();
      if (editing) {
        await updateCategory(editing.id, payload, token);
        toast.push({ variant: "success", title: "Cập nhật danh mục thành công" });
      } else {
        await createCategory(payload, token);
        toast.push({ variant: "success", title: "Tạo danh mục thành công" });
      }
      setFormOpen(false);
      await loadCategories();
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
      await deleteCategory(deleting.id, token);
      toast.push({
        variant: "warning",
        title: "Đã ẩn danh mục",
        description: deleting.name,
      });
      setDeleting(null);
      await loadCategories();
    } catch (err) {
      toast.push({
        variant: "error",
        title: "Không thể ẩn danh mục",
        description: extractApiErrorMessage(err),
      });
    } finally {
      setDeleteLoading(false);
    }
  }

  return (
    <div className="space-y-6">
        <div className="space-y-2">
          <Breadcrumb
            items={[
              { label: "Tổng quan", href: "/admin" },
              { label: "Danh mục sản phẩm" },
            ]}
          />
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold tracking-[-0.02em] text-ink">
                Danh mục sản phẩm
              </h1>
              <p className="mt-1 text-sm text-ink-secondary">
                Kết nối API <code className="text-brand-700 font-medium">/api/v1/categories</code>
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
                onClick={() => void loadCategories()}
              >
                Tải lại
              </Button>
              <Button
                size="sm"
                leftIcon={<Plus className="h-3.5 w-3.5" />}
                onClick={openCreateModal}
                disabled={!isAdmin}
              >
                Thêm danh mục
              </Button>
            </div>
          </div>
        </div>

        {!isAdmin && (
          <Alert variant="info" title="Chế độ xem công khai">
            Đăng nhập bằng tài khoản ADMIN ở góc phải trên để tạo, sửa, ẩn danh mục và xem các danh mục đã ẩn.
          </Alert>
        )}

        <Card>
          <CardContent className="flex flex-wrap items-center justify-between gap-4 py-4">
            <Input
              wrapperClassName="w-full sm:w-80"
              placeholder="Tìm theo tên hoặc slug..."
              leftIcon={<Search className="h-4 w-4" />}
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
            />
            {isAdmin && (
              <Checkbox
                checked={includeInactive}
                onChange={(e) => setIncludeInactive(e.target.checked)}
                label="Hiển thị danh mục đã ẩn"
              />
            )}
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
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </CardContent>
          </Card>
        ) : filteredCategories.length === 0 ? (
          <EmptyState
            icon={<Tags className="h-5 w-5" aria-hidden="true" />}
            title="Chưa có danh mục nào"
            description={
              keyword
                ? "Không tìm thấy danh mục khớp với từ khóa hiện tại."
                : "Bắt đầu bằng cách thêm danh mục đầu tiên cho cửa hàng."
            }
            action={
              isAdmin && !keyword ? (
                <Button size="sm" leftIcon={<Plus className="h-3.5 w-3.5" />} onClick={openCreateModal}>
                  Thêm danh mục
                </Button>
              ) : undefined
            }
          />
        ) : (
          <TableContainer>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Tên danh mục</TableHead>
                  <TableHead>Slug</TableHead>
                  <TableHead>Mô tả</TableHead>
                  <TableHead>Trạng thái</TableHead>
                  <TableHead>Cập nhật</TableHead>
                  {isAdmin && <TableHead className="text-right">Thao tác</TableHead>}
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredCategories.map((category) => (
                  <TableRow key={category.id}>
                    <TableCell className="font-medium text-ink">{category.name}</TableCell>
                    <TableCell className="text-xs font-medium text-brand-700">
                      {category.slug}
                    </TableCell>
                    <TableCell className="max-w-xs truncate text-xs text-ink-secondary">
                      {category.description || "—"}
                    </TableCell>
                    <TableCell>
                      <Badge variant={category.active ? "success" : "neutral"} dot>
                        {category.active ? "Hoạt động" : "Đã ẩn"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-xs text-ink-muted whitespace-nowrap">
                      {formatDateTimeVI(category.updatedAt)}
                    </TableCell>
                    {isAdmin && (
                      <TableCell className="text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            leftIcon={<Pencil className="h-3.5 w-3.5" />}
                            onClick={() => openEditModal(category)}
                          >
                            Sửa
                          </Button>
                          {category.active && (
                            <Button
                              variant="ghost"
                              size="sm"
                              className="text-danger hover:bg-danger-bg hover:text-danger"
                              leftIcon={<Trash2 className="h-3.5 w-3.5" />}
                              onClick={() => setDeleting(category)}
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
        )}

      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? "Chỉnh sửa danh mục" : "Thêm danh mục mới"}
        description="Slug sẽ tự động sinh từ tên danh mục nếu bạn để trống."
        footer={
          <>
            <Button variant="outline" onClick={() => setFormOpen(false)}>
              Hủy
            </Button>
            <Button type="submit" form="category-form" loading={submitting}>
              {editing ? "Lưu thay đổi" : "Tạo danh mục"}
            </Button>
          </>
        }
      >
        <form id="category-form" onSubmit={handleSubmit} className="space-y-4">
          {formError && <Alert variant="danger">{formError}</Alert>}
          <Input
            label="Tên danh mục"
            required
            placeholder="Ví dụ: Điện thoại di động"
            value={form.name}
            onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
          />
          <Input
            label="Slug"
            placeholder="dien-thoai-di-dong"
            helperText="Bỏ trống để backend tự tạo từ tên."
            value={form.slug}
            onChange={(e) => setForm((prev) => ({ ...prev, slug: e.target.value }))}
          />
          <Textarea
            label="Mô tả"
            placeholder="Mô tả ngắn về nhóm sản phẩm..."
            rows={3}
            value={form.description}
            onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))}
          />
          <Checkbox
            checked={form.active}
            onChange={(e) => setForm((prev) => ({ ...prev, active: e.target.checked }))}
            label="Đang hoạt động"
            description="Bỏ chọn để ẩn danh mục (không cho ẩn nếu còn sản phẩm active)."
          />
        </form>
      </Modal>

      <Modal
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        title="Xác nhận ẩn danh mục"
        description="Hệ thống chỉ ẩn mềm (active = false), không xóa cứng dữ liệu."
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
          Bạn có chắc muốn ẩn danh mục{" "}
          <span className="font-semibold text-ink">{deleting?.name}</span>?
        </p>
      </Modal>
    </div>
  );
}
