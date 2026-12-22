"use client";

import { useState } from "react";
import { FolderTree, Pencil, Plus, Trash2, X } from "lucide-react";
import { createCategory, deleteCategory, updateCategory } from "@/lib/product-api";
import { extractErrorMessage } from "@/lib/format";
import type { CategoryResponse } from "@/types/product";

interface CategoryDrawerProps {
  open: boolean;
  categories: CategoryResponse[];
  accessToken: string | null;
  onRequireAuth: () => void;
  onClose: () => void;
  onChanged: () => Promise<void>;
  onNotify: (message: string, tone?: "success" | "error") => void;
}

export function CategoryDrawer({
  open,
  categories,
  accessToken,
  onRequireAuth,
  onClose,
  onChanged,
  onNotify,
}: CategoryDrawerProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [parentId, setParentId] = useState("");
  const [description, setDescription] = useState("");
  const [sortOrder, setSortOrder] = useState(0);
  const [active, setActive] = useState(true);
  const [saving, setSaving] = useState(false);

  if (!open) return null;

  function resetForm() {
    setEditingId(null);
    setName("");
    setParentId("");
    setDescription("");
    setSortOrder(0);
    setActive(true);
  }

  function startEdit(cat: CategoryResponse) {
    setEditingId(cat.id);
    setName(cat.name);
    setParentId(cat.parentId ?? "");
    setDescription(cat.description ?? "");
    setSortOrder(cat.sortOrder);
    setActive(cat.active);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!accessToken) {
      onRequireAuth();
      return;
    }
    setSaving(true);
    try {
      const payload = {
        name: name.trim(),
        parentId: parentId || null,
        description: description.trim() || undefined,
        sortOrder: Number(sortOrder) || 0,
        active,
      };
      if (editingId) {
        await updateCategory(editingId, payload, accessToken);
        onNotify("Đã cập nhật danh mục");
      } else {
        await createCategory(payload, accessToken);
        onNotify("Đã tạo danh mục mới");
      }
      resetForm();
      await onChanged();
    } catch (err) {
      onNotify(extractErrorMessage(err, "Không thể lưu danh mục"), "error");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(cat: CategoryResponse) {
    if (!accessToken) {
      onRequireAuth();
      return;
    }
    if (!window.confirm(`Xóa danh mục "${cat.name}"?`)) return;
    try {
      await deleteCategory(cat.id, accessToken);
      onNotify("Đã xóa danh mục");
      if (editingId === cat.id) resetForm();
      await onChanged();
    } catch (err) {
      onNotify(extractErrorMessage(err, "Không thể xóa danh mục"), "error");
    }
  }

  return (
    <div className="fixed inset-0 z-40 flex justify-end bg-slate-950/30 backdrop-blur-[2px]">
      <div className="flex h-full w-full max-w-lg flex-col bg-white shadow-drawer">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
              <FolderTree className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-slate-900">Quản lý danh mục</h2>
              <p className="text-xs text-slate-500">{categories.length} danh mục trong hệ thống</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto p-6">
          <form onSubmit={handleSubmit} className="space-y-3.5 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                {editingId ? "Chỉnh sửa danh mục" : "Thêm danh mục mới"}
              </span>
              {editingId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="text-xs font-medium text-slate-500 hover:text-slate-900"
                >
                  Hủy sửa
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Tên danh mục (VD: Thiết bị công nghệ)"
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm outline-none transition focus:border-slate-900"
                />
              </div>

              <select
                value={parentId}
                onChange={(e) => setParentId(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-slate-900"
              >
                <option value="">Không có danh mục cha</option>
                {categories
                  .filter((c) => c.id !== editingId)
                  .map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
              </select>

              <input
                type="number"
                value={sortOrder}
                onChange={(e) => setSortOrder(Number(e.target.value))}
                placeholder="Thứ tự"
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-slate-900"
              />
            </div>

            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Mô tả ngắn (tùy chọn)"
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm outline-none focus:border-slate-900"
            />

            <div className="flex items-center justify-between pt-1">
              <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={active}
                  onChange={(e) => setActive(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-slate-900 focus:ring-slate-900"
                />
                Hiển thị danh mục
              </label>

              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white transition hover:bg-slate-800 disabled:opacity-60"
              >
                <Plus className="h-3.5 w-3.5" />
                {saving ? "Đang lưu..." : editingId ? "Lưu thay đổi" : "Thêm danh mục"}
              </button>
            </div>
          </form>

          <div className="space-y-2">
            {categories.map((cat) => (
              <div
                key={cat.id}
                className="group flex items-center justify-between rounded-xl border border-slate-200/70 bg-white px-4 py-3 transition hover:border-slate-300"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="truncate text-sm font-semibold text-slate-900">{cat.name}</span>
                    {!cat.active && (
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-500">
                        Ẩn
                      </span>
                    )}
                  </div>
                  <p className="truncate text-xs text-slate-500">
                    /{cat.slug}
                    {cat.parentName ? ` · Thuộc ${cat.parentName}` : ""}
                  </p>
                </div>

                <div className="flex items-center gap-1 opacity-80 transition group-hover:opacity-100">
                  <button
                    type="button"
                    onClick={() => startEdit(cat)}
                    className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                    title="Chỉnh sửa"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(cat)}
                    className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                    title="Xóa"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
