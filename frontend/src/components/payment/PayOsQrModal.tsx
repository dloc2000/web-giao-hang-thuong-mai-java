"use client";

import { useCallback, useEffect, useState } from "react";
import QRCode from "qrcode";
import {
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  QrCode,
  RefreshCw,
  X,
  XCircle,
} from "lucide-react";
import { Alert, Button } from "@/components/ui";
import { extractApiErrorMessage, getStoredAccessToken } from "@/lib/auth";
import { formatCurrencyVND } from "@/lib/format";
import { cancelOrderPayment, fetchOrderPayment } from "@/lib/payment-api";
import type { PaymentResponse } from "@/types/api";

const BANK_BY_BIN: Record<string, string> = {
  "970422": "MB Bank",
  "970436": "Vietcombank",
  "970407": "Techcombank",
  "970416": "ACB",
  "970418": "BIDV",
  "970415": "VietinBank",
  "970423": "TPBank",
  "970432": "VPBank",
  "970403": "Sacombank",
  "970405": "Agribank",
  "970441": "VIB",
  "970437": "HDBank",
  "970448": "OCB",
  "970426": "MSB",
  "970443": "SHB",
};

interface PayOsQrModalProps {
  payment: PaymentResponse | null;
  onClose: () => void;
  onPaid?: (payment: PaymentResponse) => void;
}

export function PayOsQrModal({ payment, onClose, onPaid }: PayOsQrModalProps) {
  const [current, setCurrent] = useState<PaymentResponse | null>(payment);
  const [qrDataUrl, setQrDataUrl] = useState<string>("");
  const [checking, setChecking] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setCurrent(payment);
    setError(null);
  }, [payment]);

  useEffect(() => {
    if (!current?.qrCode) {
      setQrDataUrl("");
      return;
    }
    let active = true;
    QRCode.toDataURL(current.qrCode, {
      width: 280,
      margin: 2,
      color: { dark: "#0f172a", light: "#ffffff" },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        if (active) setQrDataUrl("");
      });
    return () => {
      active = false;
    };
  }, [current?.qrCode]);

  const checkStatus = useCallback(async () => {
    if (!current) return;
    const token = getStoredAccessToken();
    if (!token) return;
    setChecking(true);
    try {
      const res = await fetchOrderPayment(current.orderId, token);
      if (res.data) {
        setCurrent(res.data);
        if (res.data.status === "PAID") {
          onPaid?.(res.data);
        }
      }
    } catch {
      // silent during polling
    } finally {
      setChecking(false);
    }
  }, [current, onPaid]);

  useEffect(() => {
    if (!current || current.status !== "PENDING") return;
    const timer = window.setInterval(() => {
      void checkStatus();
    }, 3500);
    return () => window.clearInterval(timer);
  }, [current, checkStatus]);

  if (!current) return null;

  async function handleCopy(key: string, value?: string | null) {
    if (!value) return;
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      // ignore
    }
  }

  async function handleCancel() {
    if (!current) return;
    const token = getStoredAccessToken();
    if (!token) return;
    setCancelling(true);
    setError(null);
    try {
      const res = await cancelOrderPayment(current.orderId, "Khách hàng hủy tại màn hình QR", token);
      if (res.data) setCurrent(res.data);
    } catch (err) {
      setError(extractApiErrorMessage(err, "Không thể hủy yêu cầu thanh toán"));
    } finally {
      setCancelling(false);
    }
  }

  const bankName = (current.bin && BANK_BY_BIN[current.bin]) || (current.bin ? `BIN ${current.bin}` : "Ngân hàng");

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs">
      <div className="w-full max-w-2xl overflow-hidden rounded-xl border border-border bg-surface shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-border px-5 py-4">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-brand-700 text-white">
              <QrCode className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-base font-bold text-ink">Thanh toán VietQR · payOS</h2>
              <p className="text-xs text-ink-muted">
                Đơn hàng <span className="font-mono font-semibold text-brand-700">{current.orderCode}</span>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-ink-muted hover:bg-surface-muted hover:text-ink"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-6">
          {error && (
            <div className="mb-4">
              <Alert variant="danger">{error}</Alert>
            </div>
          )}

          {current.status === "PAID" ? (
            <div className="flex flex-col items-center py-8 text-center">
              <span className="inline-flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
                <CheckCircle2 className="h-8 w-8" />
              </span>
              <h3 className="mt-4 text-lg font-bold text-ink">Thanh toán thành công!</h3>
              <p className="mt-1 text-sm text-ink-secondary">
                Đơn hàng <strong>{current.orderCode}</strong> ({formatCurrencyVND(current.amount)}) đã được xác nhận thanh toán qua payOS.
              </p>
              <Button className="mt-6" onClick={onClose}>
                Xem đơn hàng của tôi
              </Button>
            </div>
          ) : current.status === "CANCELLED" || current.status === "EXPIRED" ? (
            <div className="flex flex-col items-center py-8 text-center">
              <span className="inline-flex h-14 w-14 items-center justify-center rounded-full bg-rose-50 text-danger">
                <XCircle className="h-8 w-8" />
              </span>
              <h3 className="mt-4 text-lg font-bold text-ink">
                {current.status === "EXPIRED" ? "Mã QR đã hết hạn" : "Đã hủy yêu cầu thanh toán"}
              </h3>
              <p className="mt-1 text-sm text-ink-secondary">
                Bạn có thể tạo lại mã QR mới trong trang Lịch sử đơn hàng.
              </p>
              <Button className="mt-6" variant="outline" onClick={onClose}>
                Đóng
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
              {/* QR Column */}
              <div className="flex flex-col items-center justify-center rounded-xl border border-border bg-canvas p-4">
                {qrDataUrl ? (
                  <img
                    src={qrDataUrl}
                    alt="Mã VietQR payOS"
                    className="h-56 w-56 rounded-lg border border-border bg-white p-2 shadow-xs"
                  />
                ) : (
                  <div className="flex h-56 w-56 items-center justify-center rounded-lg border border-dashed border-border text-xs text-ink-muted">
                    Đang tạo mã QR...
                  </div>
                )}
                <p className="mt-3 text-center text-xs text-ink-secondary">
                  Mở app Ngân hàng bất kỳ và quét mã <strong>VietQR</strong> để thanh toán tự động.
                </p>
                <div className="mt-2 inline-flex items-center gap-1.5 text-[11px] font-medium text-brand-700">
                  <RefreshCw className={`h-3 w-3 ${checking ? "animate-spin" : ""}`} />
                  Tự động cập nhật trạng thái sau khi chuyển khoản
                </div>
              </div>

              {/* Transfer Details */}
              <div className="flex flex-col justify-between space-y-4">
                <div className="space-y-3 text-sm">
                  <div className="rounded-lg border border-border bg-canvas px-3.5 py-2.5">
                    <p className="text-[11px] text-ink-muted">Số tiền cần thanh toán</p>
                    <div className="mt-0.5 flex items-center justify-between">
                      <span className="text-lg font-bold text-brand-700 tabular-nums">
                        {formatCurrencyVND(current.amount)}
                      </span>
                      <button
                        type="button"
                        onClick={() => void handleCopy("amount", String(Math.round(current.amount)))}
                        className="rounded p-1 text-ink-muted hover:bg-surface-muted hover:text-ink"
                        title="Sao chép số tiền"
                      >
                        {copiedKey === "amount" ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                      </button>
                    </div>
                  </div>

                  <div className="space-y-2 rounded-lg border border-border bg-surface px-3.5 py-3 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-ink-muted">Ngân hàng</span>
                      <span className="font-semibold text-ink">{bankName}</span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-ink-muted">Số tài khoản</span>
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono font-semibold text-ink">{current.accountNumber}</span>
                        <button
                          type="button"
                          onClick={() => void handleCopy("acc", current.accountNumber)}
                          className="text-ink-muted hover:text-ink"
                        >
                          {copiedKey === "acc" ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                        </button>
                      </div>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-ink-muted">Chủ tài khoản</span>
                      <span className="truncate font-semibold text-ink">{current.accountName}</span>
                    </div>
                    <div className="flex items-center justify-between gap-2 border-t border-border pt-2">
                      <span className="text-ink-muted">Nội dung CK</span>
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono font-bold text-brand-700">{current.description}</span>
                        <button
                          type="button"
                          onClick={() => void handleCopy("desc", current.description)}
                          className="text-ink-muted hover:text-ink"
                        >
                          {copiedKey === "desc" ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  <Button
                    type="button"
                    fullWidth
                    loading={checking}
                    leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
                    onClick={() => void checkStatus()}
                  >
                    Kiểm tra trạng thái thanh toán
                  </Button>
                  <div className="grid grid-cols-2 gap-2">
                    {current.checkoutUrl && (
                      <a
                        href={current.checkoutUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-center gap-1.5 rounded-sm border border-border bg-surface px-3 py-2 text-xs font-semibold text-ink transition hover:bg-surface-muted"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                        Mở trang payOS
                      </a>
                    )}
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      loading={cancelling}
                      onClick={() => void handleCancel()}
                    >
                      Hủy mã QR
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
