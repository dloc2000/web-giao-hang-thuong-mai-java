"use client";

import { useEffect, useState } from "react";
import { ArrowDownLeft, ArrowUpRight, Boxes, History, X } from "lucide-react";
import { adjustVariantInventory, fetchInventoryMovements } from "@/lib/product-api";
import { extractErrorMessage, formatDateTime } from "@/lib/format";
import type {
  InventoryMovementResponse,
  InventoryMovementType,
  ProductResponse,
} from "@/types/product";

interface InventoryDrawerProps {
  product: ProductResponse | null;
  accessToken: string | null;
  onRequireAuth: () => void;
  onClose: () => void;
  onAdjusted: () => Promise<void>;
  onNotify: (message: string, tone?: "success" | "error") => void;
}

export function InventoryDrawer({
  product,
  accessToken,
  onRequireAuth,
  onClose,
  onAdjusted,
  onNotify,
}: InventoryDrawerProps) {
  const [selectedVariantId, setSelectedVariantId] = useState<string>("");
  const [movementType, setMovementType] = useState<InventoryMovementType>("IMPORT");
  const [quantity, setQuantity] = useState<number>(10);
  const [direction, setDirection] = useState<"IN" | "OUT">("IN");
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [movements, setMovements] = useState<InventoryMovementResponse[]>([]);
  const [loadingLogs, setLoadingLogs] = useState(false);

  useEffect(() => {
    if (product && product.variants.length > 0) {
      setSelectedVariantId(product.variants[0].id);
    } else {
      setSelectedVariantId("");
      setMovements([]);
    }
  }, [product]);

  useEffect(() => {
    if (!selectedVariantId || !accessToken) {
      setMovements([]);
      return;
    }
    let cancelled = false;
    setLoadingLogs(true);
    fetchInventoryMovements(selectedVariantId, accessToken)
      .then((res) => {
        if (!cancelled) setMovements(res.items);
      })
      .catch(() => {
        if (!cancelled) setMovements([]);
      })
      .finally(() => {
        if (!cancelled) setLoadingLogs(false);
      });
    return () => {
      cancelled = true;
    };
  }, [selectedVariantId, accessToken]);

  if (!product) return null;

  const activeVariant = product.variants.find((v) => v.id === selectedVariantId) ?? product.variants[0];

  async function handleAdjust(e: React.FormEvent) {
    e.preventDefault();
    if (!activeVariant) return;
    if (!accessToken) {
      onRequireAuth();
      return;
    }
    const delta = direction === "IN" ? Math.abs(quantity) : -Math.abs(quantity);
    if (delta === 0) {
      onNotify("Số lượng điều chỉnh phải lớn hơn 0", "error");
      return;
    }
    setSaving(true);
    try {
      await adjustVariantInventory(
        activeVariant.id,
        {
          movementType: direction === "IN" ? movementType : "ADJUSTMENT",
          quantityDelta: delta,
          note: note.trim() || undefined,
        },
        accessToken
      );
      onNotify(`Đã cập nhật tồn kho SKU ${activeVariant.sku}`);
      setNote("");
      await onAdjusted();
      const refreshed = await fetchInventoryMovements(activeVariant.id, accessToken);
      setMovements(refreshed.items);
    } catch (err) {
      onNotify(extractErrorMessage(err, "Không thể điều chỉnh tồn kho"), "error");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-40 flex justify-end bg-slate-950/30 backdrop-blur-[2px]">
      <div className="flex h-full w-full max-w-lg flex-col bg-white shadow-drawer">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
              <Boxes className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <h2 className="truncate text-base font-semibold text-slate-900">Điều chỉnh tồn kho</h2>
              <p className="truncate text-xs text-slate-500">{product.name}</p>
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
          {/* Variant selector */}
          <div className="space-y-2">
            <label className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Chọn biến thể (SKU)
            </label>
            <div className="grid grid-cols-1 gap-2">
              {product.variants.map((variant) => {
                const selected = variant.id === activeVariant?.id;
                return (
                  <button
                    key={variant.id}
                    type="button"
                    onClick={() => setSelectedVariantId(variant.id)}
                    className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-left transition ${
                      selected
                        ? "border-slate-900 bg-slate-900 text-white"
                        : "border-slate-200 bg-white text-slate-800 hover:border-slate-300"
                    }`}
                  >
                    <div>
                      <p className="text-sm font-semibold">{variant.name}</p>
                      <p className={`text-xs ${selected ? "text-slate-300" : "text-slate-500"}`}>
                        SKU: {variant.sku}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-bold">{variant.availableStock} khả dụng</p>
                      <p className={`text-[11px] ${selected ? "text-slate-300" : "text-slate-400"}`}>
                        Tổng {variant.stockQuantity} · Giữ {variant.reservedQuantity}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Adjustment form */}
          <form onSubmit={handleAdjust} className="space-y-4 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4">
            <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-200/70 p-1">
              <button
                type="button"
                onClick={() => {
                  setDirection("IN");
                  setMovementType("IMPORT");
                }}
                className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition ${
                  direction === "IN" ? "bg-white text-emerald-700 shadow-sm" : "text-slate-600"
                }`}
              >
                <ArrowDownLeft className="h-3.5 w-3.5" />
                Nhập thêm kho
              </button>
              <button
                type="button"
                onClick={() => {
                  setDirection("OUT");
                  setMovementType("ADJUSTMENT");
                }}
                className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition ${
                  direction === "OUT" ? "bg-white text-rose-700 shadow-sm" : "text-slate-600"
                }`}
              >
                <ArrowUpRight className="h-3.5 w-3.5" />
                Giảm / Kiểm kê
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-700">Số lượng</label>
                <input
                  type="number"
                  min={1}
                  required
                  value={quantity}
                  onChange={(e) => setQuantity(Math.max(1, Number(e.target.value)))}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold outline-none focus:border-slate-900"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-700">Dự kiến sau điều chỉnh</label>
                <div className="flex h-[38px] items-center rounded-xl border border-slate-200 bg-slate-100 px-3 text-sm font-bold text-slate-900">
                  {activeVariant
                    ? activeVariant.stockQuantity + (direction === "IN" ? quantity : -quantity)
                    : 0}
                </div>
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-700">Ghi chú phiếu kho</label>
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="VD: Nhập lô hàng tháng 12 hoặc kiểm kê kho..."
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-slate-900"
              />
            </div>

            <button
              type="submit"
              disabled={saving}
              className="w-full rounded-xl bg-slate-900 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:opacity-60"
            >
              {saving ? "Đang cập nhật..." : "Xác nhận điều chỉnh kho"}
            </button>
          </form>

          {/* Movement logs */}
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <History className="h-3.5 w-3.5" />
              Lịch sử biến động gần đây
            </div>

            {!accessToken ? (
              <p className="rounded-xl border border-dashed border-slate-200 p-4 text-center text-xs text-slate-500">
                Đăng nhập Admin để xem nhật ký biến động tồn kho chi tiết.
              </p>
            ) : loadingLogs ? (
              <p className="py-4 text-center text-xs text-slate-400">Đang tải lịch sử...</p>
            ) : movements.length === 0 ? (
              <p className="rounded-xl border border-dashed border-slate-200 p-4 text-center text-xs text-slate-500">
                Chưa có biến động kho nào cho SKU này.
              </p>
            ) : (
              <div className="space-y-2">
                {movements.map((m) => (
                  <div
                    key={m.id}
                    className="flex items-start justify-between rounded-xl border border-slate-100 bg-slate-50/70 px-3.5 py-2.5"
                  >
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2">
                        <span className="rounded-md bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-700 ring-1 ring-slate-200">
                          {m.movementType}
                        </span>
                        <span className="text-[11px] text-slate-400">{formatDateTime(m.createdAt)}</span>
                      </div>
                      <p className="text-xs text-slate-600">{m.note || "Cập nhật tự động"}</p>
                    </div>
                    <div className="text-right">
                      <span
                        className={`text-sm font-bold ${
                          m.quantityDelta > 0 ? "text-emerald-600" : "text-rose-600"
                        }`}
                      >
                        {m.quantityDelta > 0 ? `+${m.quantityDelta}` : m.quantityDelta}
                      </span>
                      <p className="text-[11px] text-slate-400">Tồn: {m.stockAfter}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
