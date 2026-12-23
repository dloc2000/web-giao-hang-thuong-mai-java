"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Banknote,
  Calculator,
  CheckCircle2,
  Plane,
  QrCode,
  ShoppingCart,
  Truck,
} from "lucide-react";
import { AppHeader } from "@/components/layout/AppHeader";
import { PayOsQrModal } from "@/components/payment/PayOsQrModal";
import {
  Alert,
  Breadcrumb,
  Button,
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
  EmptyState,
  Input,
  Skeleton,
  Textarea,
  useToast,
} from "@/components/ui";
import { extractApiErrorMessage, getStoredAccessToken, getStoredUser } from "@/lib/auth";
import { fetchCart, notifyCartUpdated } from "@/lib/cart-api";
import { formatCurrencyVND } from "@/lib/format";
import { checkoutOrder } from "@/lib/order-api";
import { createPayOsPayment } from "@/lib/payment-api";
import { calculateCartShippingFee } from "@/lib/shipping-api";
import type { CartResponse, PaymentMethod, PaymentResponse, ShippingFeeResponse } from "@/types/api";

const POPULAR_PROVINCES = [
  "Hà Nội",
  "TP. Hồ Chí Minh",
  "Đà Nẵng",
  "Hải Phòng",
  "Cần Thơ",
  "Bình Dương",
  "Đồng Nai",
  "Bắc Ninh",
  "Khánh Hòa",
  "Nghệ An",
];

export function CheckoutView() {
  const router = useRouter();
  const toast = useToast();
  const [cart, setCart] = useState<CartResponse | null>(null);
  const [isLoggedIn, setIsLoggedIn] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [authVersion, setAuthVersion] = useState(0);

  const [recipientName, setRecipientName] = useState("");
  const [recipientPhone, setRecipientPhone] = useState("");
  const [province, setProvince] = useState("TP. Hồ Chí Minh");
  const [district, setDistrict] = useState("Quận 1");
  const [ward, setWard] = useState("");
  const [streetAddress, setStreetAddress] = useState("");
  const [transport, setTransport] = useState<"road" | "fly">("road");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("PAYOS");
  const [note, setNote] = useState("");
  const [activePayment, setActivePayment] = useState<PaymentResponse | null>(null);

  const [shippingQuote, setShippingQuote] = useState<ShippingFeeResponse | null>(null);
  const [quoteLoading, setQuoteLoading] = useState(false);
  const [quoteError, setQuoteError] = useState<string | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const loadCart = useCallback(async () => {
    const token = getStoredAccessToken();
    if (!token) {
      setIsLoggedIn(false);
      setCart(null);
      setLoading(false);
      return;
    }

    setIsLoggedIn(true);
    const user = getStoredUser();
    if (user) {
      setRecipientName((prev) => prev || user.fullName);
      setRecipientPhone((prev) => prev || user.phone || "");
    }

    setLoading(true);
    setError(null);
    try {
      const response = await fetchCart(token);
      setCart(response.data ?? null);
    } catch (err) {
      setError(extractApiErrorMessage(err, "Không thể tải thông tin giỏ hàng"));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadCart();
  }, [loadCart, authVersion]);

  const handleCalculateShipping = useCallback(async () => {
    const token = getStoredAccessToken();
    if (!token || !cart || cart.items.length === 0) return;
    if (!province.trim() || !district.trim()) {
      setQuoteError("Vui lòng nhập Tỉnh/Thành phố và Quận/Huyện để tính phí GHTK.");
      return;
    }

    setQuoteLoading(true);
    setQuoteError(null);
    try {
      const res = await calculateCartShippingFee(
        {
          province: province.trim(),
          district: district.trim(),
          ward: ward.trim() || undefined,
          address: streetAddress.trim() || undefined,
          transport,
        },
        token
      );
      setShippingQuote(res.data ?? null);
    } catch (err) {
      setShippingQuote(null);
      setQuoteError(extractApiErrorMessage(err, "Không thể tính phí giao hàng GHTK"));
    } finally {
      setQuoteLoading(false);
    }
  }, [cart, district, province, streetAddress, transport, ward]);

  useEffect(() => {
    if (!cart || cart.items.length === 0 || !province.trim() || !district.trim()) return;
    const timer = window.setTimeout(() => {
      void handleCalculateShipping();
    }, 450);
    return () => window.clearTimeout(timer);
  }, [cart, province, district, transport, handleCalculateShipping]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const token = getStoredAccessToken();
    if (!token) {
      setSubmitError("Vui lòng đăng nhập để đặt hàng.");
      return;
    }

    const fullAddress = [streetAddress.trim(), ward.trim(), district.trim(), province.trim()]
      .filter(Boolean)
      .join(", ");

    setSubmitting(true);
    setSubmitError(null);
    try {
      const response = await checkoutOrder(
        {
          recipientName: recipientName.trim(),
          recipientPhone: recipientPhone.trim(),
          shippingAddress: fullAddress,
          province: province.trim(),
          district: district.trim(),
          ward: ward.trim() || undefined,
          transport,
          paymentMethod,
          note: note.trim() || undefined,
        },
        token
      );
      notifyCartUpdated();

      if (paymentMethod === "PAYOS" && response.data) {
        const payRes = await createPayOsPayment(response.data.id, token);
        if (payRes.data) {
          setActivePayment(payRes.data);
          return;
        }
      }

      toast.push({
        variant: "success",
        title: "Đặt hàng thành công!",
        description: response.data
          ? `Mã đơn: ${response.data.orderCode} · Phí GHTK: ${formatCurrencyVND(response.data.shippingFee)}`
          : "Đơn hàng đã được tạo.",
      });
      router.push("/orders");
    } catch (err) {
      setSubmitError(extractApiErrorMessage(err, "Không thể tạo đơn hàng"));
    } finally {
      setSubmitting(false);
    }
  }

  const items = cart?.items ?? [];
  const subtotal = cart?.totalAmount ?? 0;
  const shippingFee = shippingQuote?.totalFee ?? 0;
  const grandTotal = subtotal + shippingFee;

  return (
    <div className="min-h-screen bg-canvas">
      <AppHeader onAuthChange={() => setAuthVersion((v) => v + 1)} />

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
        <div className="space-y-2">
          <Breadcrumb
            items={[
              { label: "Cửa hàng", href: "/" },
              { label: "Giỏ hàng", href: "/cart" },
              { label: "Đặt hàng" },
            ]}
          />
          <h1 className="text-2xl font-bold tracking-[-0.02em] text-ink">Xác nhận đặt hàng</h1>
          <p className="text-sm text-ink-secondary">
            Phí vận chuyển được tính tự động theo thời gian thực qua API{" "}
            <strong className="text-brand-700">Giao Hàng Tiết Kiệm (GHTK)</strong>.
          </p>
        </div>

        {error && (
          <Alert variant="danger" title="Lỗi tải giỏ hàng">
            {error}
          </Alert>
        )}

        {isLoggedIn === false ? (
          <EmptyState
            icon={<ShoppingCart className="h-5 w-5" aria-hidden="true" />}
            title="Vui lòng đăng nhập"
            description="Bạn cần đăng nhập để tiến hành đặt hàng."
          />
        ) : loading ? (
          <Card>
            <CardContent className="space-y-3">
              <Skeleton className="h-8 w-1/2" />
              <Skeleton className="h-24 w-full" />
            </CardContent>
          </Card>
        ) : items.length === 0 ? (
          <EmptyState
            icon={<ShoppingCart className="h-5 w-5" aria-hidden="true" />}
            title="Giỏ hàng đang trống"
            description="Không có sản phẩm nào để đặt hàng."
            action={
              <Link href="/">
                <Button size="sm">Quay lại cửa hàng</Button>
              </Link>
            }
          />
        ) : (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <Card accent className="lg:col-span-2">
              <CardHeader>
                <CardTitle>Thông tin người nhận & Địa chỉ giao hàng</CardTitle>
              </CardHeader>
              <form id="checkout-form" onSubmit={handleSubmit}>
                <CardContent className="space-y-4">
                  {submitError && <Alert variant="danger">{submitError}</Alert>}
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <Input
                      label="Họ tên người nhận"
                      required
                      placeholder="Nguyễn Văn Lộc"
                      value={recipientName}
                      onChange={(e) => setRecipientName(e.target.value)}
                    />
                    <Input
                      label="Số điện thoại"
                      required
                      placeholder="0901234567"
                      value={recipientPhone}
                      onChange={(e) => setRecipientPhone(e.target.value)}
                    />
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-ink">
                        Tỉnh / Thành phố *
                      </label>
                      <input
                        list="ghtk-provinces"
                        required
                        value={province}
                        onChange={(e) => setProvince(e.target.value)}
                        placeholder="VD: TP. Hồ Chí Minh"
                        className="w-full rounded-sm border border-border bg-surface px-3 py-2 text-sm text-ink outline-none focus:border-brand-600"
                      />
                      <datalist id="ghtk-provinces">
                        {POPULAR_PROVINCES.map((p) => (
                          <option key={p} value={p} />
                        ))}
                      </datalist>
                    </div>

                    <Input
                      label="Quận / Huyện *"
                      required
                      placeholder="VD: Quận 1, Quận Cầu Giấy..."
                      value={district}
                      onChange={(e) => setDistrict(e.target.value)}
                    />

                    <Input
                      label="Phường / Xã"
                      placeholder="VD: Phường Bến Nghé"
                      value={ward}
                      onChange={(e) => setWard(e.target.value)}
                    />
                  </div>

                  <Input
                    label="Địa chỉ chi tiết (Số nhà, tên đường) *"
                    required
                    placeholder="Số 123 Nguyễn Huệ"
                    value={streetAddress}
                    onChange={(e) => setStreetAddress(e.target.value)}
                  />

                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-semibold text-ink">
                        Phương thức vận chuyển GHTK
                      </label>
                      <button
                        type="button"
                        onClick={() => void handleCalculateShipping()}
                        disabled={quoteLoading}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-brand-700 hover:underline disabled:opacity-50"
                      >
                        <Calculator className="h-3.5 w-3.5" />
                        {quoteLoading ? "Đang tính cước..." : "Tính lại phí GHTK"}
                      </button>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <button
                        type="button"
                        onClick={() => setTransport("road")}
                        className={`flex items-center gap-2.5 rounded-sm border px-3.5 py-2.5 text-left text-xs transition ${
                          transport === "road"
                            ? "border-brand-600 bg-brand-50 text-brand-900"
                            : "border-border bg-surface text-ink-secondary hover:border-brand-300"
                        }`}
                      >
                        <Truck className="h-4 w-4 shrink-0" />
                        <div>
                          <p className="font-semibold">Đường bộ (Tiêu chuẩn)</p>
                          <p className="text-[11px] opacity-80">GHTK Road · Tiết kiệm</p>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => setTransport("fly")}
                        className={`flex items-center gap-2.5 rounded-sm border px-3.5 py-2.5 text-left text-xs transition ${
                          transport === "fly"
                            ? "border-brand-600 bg-brand-50 text-brand-900"
                            : "border-border bg-surface text-ink-secondary hover:border-brand-300"
                        }`}
                      >
                        <Plane className="h-4 w-4 shrink-0" />
                        <div>
                          <p className="font-semibold">Đường bay (Nhanh)</p>
                          <p className="text-[11px] opacity-80">GHTK Fly · Giao nhanh</p>
                        </div>
                      </button>
                    </div>

                    {quoteError && <Alert variant="warning">{quoteError}</Alert>}
                  </div>

                  <div className="space-y-2">
                    <label className="text-xs font-semibold text-ink">
                      Phương thức thanh toán
                    </label>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <button
                        type="button"
                        onClick={() => setPaymentMethod("PAYOS")}
                        className={`flex items-center gap-2.5 rounded-sm border px-3.5 py-2.5 text-left text-xs transition ${
                          paymentMethod === "PAYOS"
                            ? "border-brand-600 bg-brand-50 text-brand-900"
                            : "border-border bg-surface text-ink-secondary hover:border-brand-300"
                        }`}
                      >
                        <QrCode className="h-4 w-4 shrink-0" />
                        <div>
                          <p className="font-semibold">Chuyển khoản VietQR (payOS)</p>
                          <p className="text-[11px] opacity-80">Quét QR ngân hàng · Xác nhận tự động</p>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => setPaymentMethod("COD")}
                        className={`flex items-center gap-2.5 rounded-sm border px-3.5 py-2.5 text-left text-xs transition ${
                          paymentMethod === "COD"
                            ? "border-brand-600 bg-brand-50 text-brand-900"
                            : "border-border bg-surface text-ink-secondary hover:border-brand-300"
                        }`}
                      >
                        <Banknote className="h-4 w-4 shrink-0" />
                        <div>
                          <p className="font-semibold">Thanh toán khi nhận hàng (COD)</p>
                          <p className="text-[11px] opacity-80">Trả tiền mặt trực tiếp cho shipper</p>
                        </div>
                      </button>
                    </div>
                  </div>

                  <Textarea
                    label="Ghi chú giao hàng"
                    rows={2}
                    placeholder="Ví dụ: Gọi trước khi giao, giao giờ hành chính..."
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                  />
                </CardContent>
                <CardFooter>
                  <Link href="/cart">
                    <Button type="button" variant="outline" leftIcon={<ArrowLeft className="h-4 w-4" />}>
                      Quay lại giỏ
                    </Button>
                  </Link>
                  <Button
                    type="submit"
                    loading={submitting}
                    leftIcon={paymentMethod === "PAYOS" ? <QrCode className="h-4 w-4" /> : <CheckCircle2 className="h-4 w-4" />}
                  >
                    {paymentMethod === "PAYOS" ? "Đặt hàng & Tạo mã VietQR" : "Xác nhận đặt hàng"}
                  </Button>
                </CardFooter>
              </form>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Sản phẩm đặt mua ({cart?.totalItems ?? 0})</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <ul className="divide-y divide-border">
                  {items.map((item) => (
                    <li key={item.id} className="flex items-start justify-between gap-3 py-2.5 first:pt-0">
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-ink truncate">{item.productName}</p>
                        <p className="text-xs text-ink-muted">
                          {item.productSku} · × {item.quantity}
                        </p>
                      </div>
                      <span className="text-sm font-medium text-ink whitespace-nowrap tabular-nums">
                        {formatCurrencyVND(item.lineTotal)}
                      </span>
                    </li>
                  ))}
                </ul>

                <div className="border-t border-border pt-3 space-y-2 text-sm">
                  <div className="flex justify-between text-ink-secondary">
                    <span>Tạm tính</span>
                    <span className="tabular-nums">{formatCurrencyVND(subtotal)}</span>
                  </div>

                  <div className="flex justify-between text-ink-secondary">
                    <span>Phí vận chuyển (GHTK)</span>
                    <span className="tabular-nums font-medium text-ink">
                      {quoteLoading ? "Đang tính..." : formatCurrencyVND(shippingFee)}
                    </span>
                  </div>

                  {shippingQuote && (
                    <div className="rounded-sm border border-border bg-canvas px-3 py-2 text-xs text-ink-secondary space-y-1">
                      <div className="flex justify-between">
                        <span>Cước chính ({shippingQuote.weightGrams}g)</span>
                        <span className="tabular-nums">{formatCurrencyVND(shippingQuote.shipFeeOnly)}</span>
                      </div>
                      {shippingQuote.insuranceFee > 0 && (
                        <div className="flex justify-between">
                          <span>Phí bảo hiểm</span>
                          <span className="tabular-nums">
                            {formatCurrencyVND(shippingQuote.insuranceFee)}
                          </span>
                        </div>
                      )}
                      {shippingQuote.extraFees.map((ext) => (
                        <div key={ext.type + ext.title} className="flex justify-between">
                          <span>{ext.title}</span>
                          <span className="tabular-nums">{formatCurrencyVND(ext.amount)}</span>
                        </div>
                      ))}
                      <p className="pt-1 text-[11px] text-ink-muted">
                        Tuyến: {shippingQuote.pickupLocation} → {shippingQuote.deliveryLocation}
                      </p>
                    </div>
                  )}

                  <div className="flex justify-between border-t border-border pt-2 text-base font-bold text-ink">
                    <span>Tổng cộng</span>
                    <span className="text-brand-700 tabular-nums">
                      {formatCurrencyVND(grandTotal)}
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </main>

      <PayOsQrModal
        payment={activePayment}
        onClose={() => {
          setActivePayment(null);
          router.push("/orders");
        }}
        onPaid={() => {
          toast.push({
            variant: "success",
            title: "Thanh toán VietQR thành công!",
            description: "Đơn hàng của bạn đang được xử lý.",
          });
        }}
      />
    </div>
  );
}
