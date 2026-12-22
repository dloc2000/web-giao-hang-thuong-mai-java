"use client";

import { useEffect, useState } from "react";
import { ImagePlus, Layers, PackagePlus, Plus, Star, Trash2, X } from "lucide-react";
import { createProduct, updateProduct } from "@/lib/product-api";
import { extractErrorMessage } from "@/lib/format";
import type {
  CategoryResponse,
  ProductImageRequest,
  ProductResponse,
  ProductStatus,
  ProductVariantRequest,
} from "@/types/product";

interface ProductDrawerProps {
  open: boolean;
  editingProduct: ProductResponse | null;
  categories: CategoryResponse[];
  accessToken: string | null;
  onRequireAuth: () => void;
  onClose: () => void;
  onSaved: () => Promise<void>;
  onNotify: (message: string, tone?: "success" | "error") => void;
}

const emptyVariant = (): ProductVariantRequest => ({
  sku: "",
  name: "Mặc định",
  price: 0,
  compareAtPrice: null,
  stockQuantity: 10,
  weightGrams: 300,
  active: true,
});

export function ProductDrawer({
  open,
  editingProduct,
  categories,
  accessToken,
  onRequireAuth,
  onClose,
  onSaved,
  onNotify,
}: ProductDrawerProps) {
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [brand, setBrand] = useState("");
  const [status, setStatus] = useState<ProductStatus>("ACTIVE");
  const [shortDescription, setShortDescription] = useState("");
  const [description, setDescription] = useState("");
  const [variants, setVariants] = useState<ProductVariantRequest[]>([emptyVariant()]);
  const [images, setImages] = useState<ProductImageRequest[]>([]);
  const [newImageUrl, setNewImageUrl] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (editingProduct) {
      setName(editingProduct.name);
      setSlug(editingProduct.slug);
      setCategoryId(editingProduct.categoryId);
      setBrand(editingProduct.brand ?? "");
      setStatus(editingProduct.status);
      setShortDescription(editingProduct.shortDescription ?? "");
      setDescription(editingProduct.description ?? "");
      setVariants(
        editingProduct.variants.length > 0
          ? editingProduct.variants.map((v) => ({
              id: v.id,
              sku: v.sku,
              name: v.name,
              attributes: v.attributes,
              price: v.price,
              compareAtPrice: v.compareAtPrice ?? null,
              stockQuantity: v.stockQuantity,
              weightGrams: v.weightGrams,
              active: v.active,
            }))
          : [emptyVariant()]
      );
      setImages(
        editingProduct.images.map((img) => ({
          id: img.id,
          imageUrl: img.imageUrl,
          altText: img.altText ?? "",
          primary: img.primary,
          sortOrder: img.sortOrder,
        }))
      );
    } else {
      setName("");
      setSlug("");
      setCategoryId(categories[0]?.id ?? "");
      setBrand("");
      setStatus("ACTIVE");
      setShortDescription("");
      setDescription("");
      setVariants([emptyVariant()]);
      setImages([]);
    }
    setNewImageUrl("");
  }, [open, editingProduct, categories]);

  if (!open) return null;

  function updateVariantField<K extends keyof ProductVariantRequest>(
    index: number,
    key: K,
    value: ProductVariantRequest[K]
  ) {
    setVariants((prev) => prev.map((item, i) => (i === index ? { ...item, [key]: value } : item)));
  }

  function addVariant() {
    setVariants((prev) => [...prev, { ...emptyVariant(), name: `Phiên bản ${prev.length + 1}` }]);
  }

  function removeVariant(index: number) {
    if (variants.length <= 1) return;
    setVariants((prev) => prev.filter((_, i) => i !== index));
  }

  function addImage() {
    const trimmed = newImageUrl.trim();
    if (!trimmed) return;
    setImages((prev) => [
      ...prev,
      {
        imageUrl: trimmed,
        altText: name || "Ảnh sản phẩm",
        primary: prev.length === 0,
        sortOrder: prev.length,
      },
    ]);
    setNewImageUrl("");
  }

  function setPrimaryImage(index: number) {
    setImages((prev) => prev.map((img, i) => ({ ...img, primary: i === index })));
  }

  function removeImage(index: number) {
    setImages((prev) => {
      const next = prev.filter((_, i) => i !== index);
      if (next.length > 0 && !next.some((img) => img.primary)) {
        next[0] = { ...next[0], primary: true };
      }
      return next;
    });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!accessToken) {
      onRequireAuth();
      return;
    }
    if (!categoryId) {
      onNotify("Vui lòng chọn hoặc tạo một danh mục trước", "error");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        categoryId,
        name: name.trim(),
        slug: slug.trim() || undefined,
        brand: brand.trim() || undefined,
        status,
        shortDescription: shortDescription.trim() || undefined,
        description: description.trim() || undefined,
        variants: variants.map((v) => ({
          ...v,
          sku: v.sku.trim().toUpperCase(),
          name: v.name.trim(),
          price: Number(v.price) || 0,
          compareAtPrice: v.compareAtPrice ? Number(v.compareAtPrice) : null,
          stockQuantity: Number(v.stockQuantity) || 0,
          weightGrams: Number(v.weightGrams) || 200,
        })),
        images: images.map((img, index) => ({
          ...img,
          sortOrder: index,
        })),
      };

      if (editingProduct) {
        await updateProduct(editingProduct.id, payload, accessToken);
        onNotify("Đã cập nhật sản phẩm thành công");
      } else {
        await createProduct(payload, accessToken);
        onNotify("Đã tạo sản phẩm mới thành công");
      }
      await onSaved();
      onClose();
    } catch (err) {
      onNotify(extractErrorMessage(err, "Không thể lưu sản phẩm"), "error");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-40 flex justify-end bg-slate-950/35 backdrop-blur-[2px]">
      <form
        onSubmit={handleSubmit}
        className="flex h-full w-full max-w-2xl flex-col bg-white shadow-drawer"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-900 text-white">
              <PackagePlus className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                {editingProduct ? "Chỉnh sửa sản phẩm" : "Tạo sản phẩm mới"}
              </h2>
              <p className="text-xs text-slate-500">
                Điền thông tin cốt lõi, biến thể SKU và hình ảnh hiển thị
              </p>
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

        {/* Body */}
        <div className="flex-1 space-y-6 overflow-y-auto p-6">
          {/* Section 1: Core Info */}
          <section className="space-y-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              1. Thông tin cơ bản
            </h3>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5 sm:col-span-2">
                <label className="text-xs font-medium text-slate-700">Tên sản phẩm *</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="VD: Tai nghe chống ồn Studio ANC Pro"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/40 px-3.5 py-2.5 text-sm outline-none transition focus:border-slate-900 focus:bg-white"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-700">Danh mục *</label>
                <select
                  required
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/40 px-3.5 py-2.5 text-sm outline-none transition focus:border-slate-900 focus:bg-white"
                >
                  <option value="" disabled>
                    Chọn danh mục...
                  </option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-700">Trạng thái</label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as ProductStatus)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/40 px-3.5 py-2.5 text-sm outline-none transition focus:border-slate-900 focus:bg-white"
                >
                  <option value="ACTIVE">Đang bán (ACTIVE)</option>
                  <option value="DRAFT">Bản nháp (DRAFT)</option>
                  <option value="INACTIVE">Tạm ẩn (INACTIVE)</option>
                  <option value="ARCHIVED">Lưu trữ (ARCHIVED)</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-700">Thương hiệu</label>
                <input
                  type="text"
                  value={brand}
                  onChange={(e) => setBrand(e.target.value)}
                  placeholder="VD: SonicLab, KeyFlow..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/40 px-3.5 py-2.5 text-sm outline-none transition focus:border-slate-900 focus:bg-white"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-700">Đường dẫn (Slug)</label>
                <input
                  type="text"
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  placeholder="Tự động tạo từ tên nếu để trống"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/40 px-3.5 py-2.5 text-sm outline-none transition focus:border-slate-900 focus:bg-white"
                />
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <label className="text-xs font-medium text-slate-700">Mô tả ngắn</label>
                <input
                  type="text"
                  value={shortDescription}
                  onChange={(e) => setShortDescription(e.target.value)}
                  placeholder="Điểm nổi bật hiển thị dưới tên sản phẩm..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/40 px-3.5 py-2.5 text-sm outline-none transition focus:border-slate-900 focus:bg-white"
                />
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <label className="text-xs font-medium text-slate-700">Mô tả chi tiết</label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Thông số kỹ thuật, chính sách bảo hành, hướng dẫn sử dụng..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/40 px-3.5 py-2.5 text-sm outline-none transition focus:border-slate-900 focus:bg-white"
                />
              </div>
            </div>
          </section>

          {/* Section 2: Variants / SKUs */}
          <section className="space-y-3 border-t border-slate-100 pt-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Layers className="h-4 w-4 text-slate-500" />
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  2. Biến thể, Giá & Vận chuyển ({variants.length} SKU)
                </h3>
              </div>
              <button
                type="button"
                onClick={addVariant}
                className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-200"
              >
                <Plus className="h-3.5 w-3.5" />
                Thêm biến thể
              </button>
            </div>

            <div className="space-y-3">
              {variants.map((variant, index) => (
                <div
                  key={variant.id ?? `new-${index}`}
                  className="rounded-2xl border border-slate-200/80 bg-slate-50/50 p-4"
                >
                  <div className="mb-3 flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-600">Biến thể #{index + 1}</span>
                    {variants.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeVariant(index)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-rose-600 hover:underline"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Xóa
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-6">
                    <div className="col-span-2 sm:col-span-3">
                      <label className="mb-1 block text-[11px] font-medium text-slate-600">
                        Tên phân loại *
                      </label>
                      <input
                        type="text"
                        required
                        value={variant.name}
                        onChange={(e) => updateVariantField(index, "name", e.target.value)}
                        placeholder="VD: Đen - Size L"
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-slate-900"
                      />
                    </div>

                    <div className="col-span-2 sm:col-span-3">
                      <label className="mb-1 block text-[11px] font-medium text-slate-600">
                        Mã SKU *
                      </label>
                      <input
                        type="text"
                        required
                        value={variant.sku}
                        onChange={(e) => updateVariantField(index, "sku", e.target.value.toUpperCase())}
                        placeholder="VD: SL-ANC-BLK"
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-mono text-sm uppercase outline-none focus:border-slate-900"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="mb-1 block text-[11px] font-medium text-slate-600">
                        Giá bán (VNĐ) *
                      </label>
                      <input
                        type="number"
                        min={0}
                        required
                        value={variant.price}
                        onChange={(e) => updateVariantField(index, "price", Number(e.target.value))}
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-slate-900"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="mb-1 block text-[11px] font-medium text-slate-600">
                        Giá gốc (so sánh)
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={variant.compareAtPrice ?? ""}
                        onChange={(e) =>
                          updateVariantField(
                            index,
                            "compareAtPrice",
                            e.target.value ? Number(e.target.value) : null
                          )
                        }
                        placeholder="Tùy chọn"
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-slate-900"
                      />
                    </div>

                    <div>
                      <label className="mb-1 block text-[11px] font-medium text-slate-600">
                        Tồn kho *
                      </label>
                      <input
                        type="number"
                        min={0}
                        required
                        value={variant.stockQuantity}
                        onChange={(e) => updateVariantField(index, "stockQuantity", Number(e.target.value))}
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-slate-900"
                      />
                    </div>

                    <div>
                      <label className="mb-1 block text-[11px] font-medium text-slate-600">
                        Nặng (g)
                      </label>
                      <input
                        type="number"
                        min={1}
                        required
                        value={variant.weightGrams ?? 200}
                        onChange={(e) => updateVariantField(index, "weightGrams", Number(e.target.value))}
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-slate-900"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Section 3: Images */}
          <section className="space-y-3 border-t border-slate-100 pt-5">
            <div className="flex items-center gap-2">
              <ImagePlus className="h-4 w-4 text-slate-500" />
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                3. Hình ảnh sản phẩm
              </h3>
            </div>

            <div className="flex gap-2">
              <input
                type="url"
                value={newImageUrl}
                onChange={(e) => setNewImageUrl(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addImage();
                  }
                }}
                placeholder="Dán URL hình ảnh (https://...) rồi bấm Thêm"
                className="flex-1 rounded-xl border border-slate-200 bg-slate-50/40 px-3.5 py-2 text-sm outline-none focus:border-slate-900 focus:bg-white"
              />
              <button
                type="button"
                onClick={addImage}
                className="rounded-xl bg-slate-100 px-4 py-2 text-xs font-semibold text-slate-800 transition hover:bg-slate-200"
              >
                Thêm ảnh
              </button>
            </div>

            {images.length > 0 && (
              <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
                {images.map((img, index) => (
                  <div
                    key={`${img.imageUrl}-${index}`}
                    className={`group relative aspect-square overflow-hidden rounded-xl border ${
                      img.primary ? "border-slate-900 ring-2 ring-slate-900/15" : "border-slate-200"
                    }`}
                  >
                    <img
                      src={img.imageUrl}
                      alt={img.altText || "Preview"}
                      className="h-full w-full object-cover"
                    />
                    <div className="absolute inset-x-0 bottom-0 flex items-center justify-between bg-gradient-to-t from-slate-950/75 to-transparent p-2">
                      <button
                        type="button"
                        onClick={() => setPrimaryImage(index)}
                        className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-semibold ${
                          img.primary ? "bg-amber-400 text-slate-950" : "bg-white/20 text-white hover:bg-white/35"
                        }`}
                      >
                        <Star className="h-2.5 w-2.5" />
                        {img.primary ? "Ảnh chính" : "Chọn"}
                      </button>
                      <button
                        type="button"
                        onClick={() => removeImage(index)}
                        className="rounded-md bg-white/20 p-1 text-white hover:bg-rose-600"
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

        {/* Footer */}
        <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 bg-slate-50/60 px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
          >
            Hủy
          </button>
          <button
            type="submit"
            disabled={saving}
            className="rounded-xl bg-slate-900 px-5 py-2 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:opacity-60"
          >
            {saving ? "Đang lưu..." : editingProduct ? "Lưu thay đổi" : "Tạo sản phẩm"}
          </button>
        </div>
      </form>
    </div>
  );
}
