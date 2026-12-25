"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Banknote,
  Check,
  CheckCircle2,
  MapPin,
  Package,
  Plane,
  QrCode,
  RefreshCw,
  ShieldCheck,
  ShoppingCart,
  Truck,
  User,
} from "lucide-react";
import { AppHeader } from "@/components/layout/AppHeader";
import { PayOsQrModal } from "@/components/payment/PayOsQrModal";
import { Alert, Button, EmptyState, Skeleton, useToast } from "@/components/ui";
import { extractApiErrorMessage, getCurrentUser, getStoredAccessToken } from "@/lib/auth";
import { fetchCart, notifyCartUpdated } from "@/lib/cart-api";
import { formatCurrencyVND } from "@/lib/format";
import { checkoutOrder } from "@/lib/order-api";
import { createPayOsPayment } from "@/lib/payment-api";
import { calculateCartShippingFee } from "@/lib/shipping-api";
import { fetchMyDeliveryAddresses, type DeliveryAddress } from "@/lib/delivery-address-api";
import {
  FALLBACK_PROVINCES_V2,
  loadVietnamProvincesV2,
  normalizeProvinceForGhtk,
  type ProvinceV2Option,
} from "@/lib/vietnam-locations";
import type { CartResponse, PaymentMethod, PaymentResponse, ShippingFeeResponse } from "@/types/api";

export function CheckoutView() {
  const router = useRouter();
  const toast = useToast();
  const [cart, setCart] = useState<CartResponse | null>(null);
  const [isLoggedIn, setIsLoggedIn] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [authVersion, setAuthVersion] = useState(0);
  const [savedAddresses, setSavedAddresses] = useState<DeliveryAddress[]>([]);
  const [selectedSavedAddressId, setSelectedSavedAddressId] = useState("");
  const [addressLoadError, setAddressLoadError] = useState<string | null>(null);

  // Hành chính 2 cấp (bỏ Quận/Huyện): Tỉnh/Thành phố -> Phường/Xã
  const [provinces, setProvinces] = useState<ProvinceV2Option[]>(FALLBACK_PROVINCES_V2);
  const [selectedProvinceCode, setSelectedProvinceCode] = useState<number>(1); // Hà Nội
  const [selectedWardName, setSelectedWardName] = useState<string>(
    FALLBACK_PROVINCES_V2[0].wards[0]?.name ?? ""
  );

  const [recipientName, setRecipientName] = useState("");
  const [recipientPhone, setRecipientPhone] = useState("");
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

  useEffect(() => {
    let active = true;
    void loadVietnamProvincesV2().then((list) => {
      if (!active || list.length === 0) return;
      setProvinces(list);
      const foundProv = list.find((p) => p.code === selectedProvinceCode) ?? list[0];
      if (foundProv) {
        setSelectedProvinceCode(foundProv.code);
        setSelectedWardName(foundProv.wards[0]?.name ?? "");
      }
    });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const selectedProvince = useMemo(
    () => provinces.find((p) => p.code === selectedProvinceCode) ?? provinces[0] ?? null,
    [provinces, selectedProvinceCode]
  );

  const availableWards = useMemo(
    () => selectedProvince?.wards ?? [],
    [selectedProvince]
  );

  const applySavedAddress = useCallback((address: DeliveryAddress) => {
    setSelectedSavedAddressId(address.id);
    setRecipientName(address.recipientName);
    setRecipientPhone(address.recipientPhone);
    setStreetAddress(address.streetAddress);
  }, []);

  useEffect(() => {
    const address = savedAddresses.find((item) => item.id === selectedSavedAddressId);
    if (!address) return;
    const normalizeLocation = (value: string) => value.trim().toLocaleLowerCase("vi-VN")
      .replace(/^(thành phố|tỉnh|tp\.?|city)\s*/i, "").trim();
    const province = provinces.find((item) => normalizeLocation(item.name) === normalizeLocation(address.province));
    if (province) {
      setSelectedProvinceCode(province.code);
      const ward = province.wards.find((item) => normalizeLocation(item.name) === normalizeLocation(address.ward));
      setSelectedWardName(ward?.name ?? address.ward);
    }
  }, [provinces, savedAddresses, selectedSavedAddressId]);

  useEffect(() => {
    let active = true;
    if (!getStoredAccessToken()) {
      setSavedAddresses([]);
      return () => { active = false; };
    }
    setAddressLoadError(null);
    void fetchMyDeliveryAddresses().then((response) => {
      if (!active) return;
      const list = response.data ?? [];
      setSavedAddresses(list);
      const defaultAddress = list.find((address) => address.defaultAddress);
      if (defaultAddress) applySavedAddress(defaultAddress);
    }).catch((err) => {
      if (active) setAddressLoadError(extractApiErrorMessage(err, "Không thể tải sổ địa chỉ"));
    });
    return () => { active = false; };
  }, [applySavedAddress, authVersion]);

  function handleProvinceChange(nextCode: number) {
    setSelectedSavedAddressId("");
    setSelectedProvinceCode(nextCode);
    const nextProv = provinces.find((p) => p.code === nextCode);
    setSelectedWardName(nextProv?.wards[0]?.name ?? "");
  }

  const loadCart = useCallback(async () => {
    const token = getStoredAccessToken();
    if (!token) {
      setIsLoggedIn(false);
      setCart(null);
      setLoading(false);
      return;
    }

    setIsLoggedIn(true);
    const user = await getCurrentUser();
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
    if (!token || !cart || cart.items.length === 0 || !selectedProvince) return;

    setQuoteLoading(true);
    setQuoteError(null);
    try {
      const res = await calculateCartShippingFee(
        {
          province: normalizeProvinceForGhtk(selectedProvince.name),
          ward: selectedWardName || undefined,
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
  }, [cart, selectedProvince, selectedWardName, transport]);

  useEffect(() => {
    if (!cart || cart.items.length === 0 || !selectedProvince) return;
    const timer = window.setTimeout(() => {
      void handleCalculateShipping();
    }, 300);
    return () => window.clearTimeout(timer);
  }, [cart, selectedProvince, selectedWardName, transport, handleCalculateShipping]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const token = getStoredAccessToken();
    if (!token) {
      setSubmitError("Vui lòng đăng nhập để đặt hàng.");
      return;
    }
    if (!selectedProvince) {
      setSubmitError("Vui lòng chọn Tỉnh/Thành phố.");
      return;
    }

    const ghtkProvince = normalizeProvinceForGhtk(selectedProvince.name);
    const fullAddress = [
      streetAddress.trim(),
      selectedWardName.trim(),
      selectedProvince.name,
    ]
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
          province: ghtkProvince,
          ward: selectedWardName.trim() || undefined,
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
    <div className="min-h-screen bg-[#F8FAFC]">
      <AppHeader onAuthChange={() => setAuthVersion((v) => v + 1)} />

      <main className="mx-auto max-w-6xl px-4 py-7 sm:px-6">
        {/* Progress Stepper */}
        <div className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <Link
              href="/cart"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 transition hover:text-slate-900"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Quay lại giỏ hàng
            </Link>
            <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
              Đặt hàng & Giao hàng
            </h1>
          </div>

          <ol className="flex items-center gap-2 text-xs font-semibold">
            <li className="flex items-center gap-1.5 text-emerald-700">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                <Check className="h-3.5 w-3.5" />
              </span>
              <span className="hidden sm:inline">Giỏ hàng</span>
            </li>
            <li className="h-px w-6 bg-slate-300" />
            <li className="flex items-center gap-1.5 text-slate-900">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-slate-900 text-white">
                2
              </span>
              <span>Giao hàng & Thanh toán</span>
            </li>
            <li className="h-px w-6 bg-slate-200" />
            <li className="flex items-center gap-1.5 text-slate-400">
              <span className="flex h-6 w-6 items-center justify-center rounded-full border border-slate-200 bg-white">
                3
              </span>
              <span className="hidden sm:inline">Hoàn tất</span>
            </li>
          </ol>
        </div>

        {error && (
          <div className="mb-5">
            <Alert variant="danger" title="Lỗi tải giỏ hàng">
              {error}
            </Alert>
          </div>
        )}

        {isLoggedIn === false ? (
          <EmptyState
            icon={<ShoppingCart className="h-5 w-5" aria-hidden="true" />}
            title="Vui lòng đăng nhập"
            description="Đăng nhập tài khoản để tiếp tục đặt hàng và tính phí vận chuyển GHTK."
          />
        ) : loading ? (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-8">
              <Skeleton className="h-56 w-full rounded-2xl" />
              <Skeleton className="h-36 w-full rounded-2xl" />
            </div>
            <div className="lg:col-span-4">
              <Skeleton className="h-80 w-full rounded-2xl" />
            </div>
          </div>
        ) : items.length === 0 ? (
          <EmptyState
            icon={<ShoppingCart className="h-5 w-5" aria-hidden="true" />}
            title="Giỏ hàng đang trống"
            description="Hãy chọn thêm sản phẩm yêu thích trước khi tiến hành đặt hàng."
            action={
              <Link href="/">
                <Button size="sm">Khám phá cửa hàng</Button>
              </Link>
            }
          />
        ) : (
          <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
            {/* Left Column: 3 Clean Steps */}
            <div className="space-y-5 lg:col-span-8">
              {submitError && <Alert variant="danger">{submitError}</Alert>}

              {/* Step 1: Recipient & 2-level Address */}
              <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs">
                <div className="flex items-center gap-3 border-b border-slate-100 px-6 py-4">
                  <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-slate-900 text-white">
                    <MapPin className="h-4 w-4" />
                  </span>
                  <div>
                    <h2 className="text-sm font-bold text-slate-900">1. Thông tin nhận hàng</h2>
                    <p className="text-xs text-slate-500">
                      Chọn Tỉnh/Thành phố và Phường/Xã để tự động tính phí giao hàng GHTK
                    </p>
                  </div>
                </div>

                <div className="space-y-4 p-6">
                  <div className="space-y-2">
                    <p className="text-xs font-semibold text-slate-700">Chọn từ sổ địa chỉ</p>
                    {addressLoadError && <p className="text-xs text-amber-700">{addressLoadError}</p>}
                    {savedAddresses.length > 0 ? (
                      <div className="grid gap-2 sm:grid-cols-2">
                        {savedAddresses.map((address) => {
                          const selected = selectedSavedAddressId === address.id;
                          return <button key={address.id} type="button" onClick={() => applySavedAddress(address)} className={`rounded-xl border p-3 text-left transition ${selected ? "border-slate-900 bg-slate-50 ring-1 ring-slate-900" : "border-slate-200 hover:border-slate-400"}`}>
                            <span className="flex items-center justify-between gap-2"><span className="text-sm font-bold text-slate-900">{address.label || "Địa chỉ giao hàng"}</span>{address.defaultAddress && <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">Mặc định</span>}</span>
                            <span className="mt-1 block text-xs font-medium text-slate-700">{address.recipientName} · {address.recipientPhone}</span>
                            <span className="mt-1 block text-xs leading-5 text-slate-500">{address.streetAddress}, {address.ward}, {address.province}</span>
                          </button>;
                        })}
                      </div>
                    ) : !addressLoadError ? <p className="text-xs text-slate-500">Bạn chưa lưu địa chỉ nào. Có thể nhập địa chỉ bên dưới hoặc thêm tại <Link href="/profile" className="font-semibold text-slate-900 underline">Hồ sơ</Link>.</p> : null}
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                        <User className="h-3.5 w-3.5 text-slate-400" />
                        Họ tên người nhận *
                      </label>
                      <input
                        type="text"
                        required
                        value={recipientName}
                        onChange={(e) => { setSelectedSavedAddressId(""); setRecipientName(e.target.value); }}
                        placeholder="Nguyễn Văn A"
                        className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-slate-900 focus:bg-white"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-slate-700">Số điện thoại *</label>
                      <input
                        type="tel"
                        required
                        value={recipientPhone}
                        onChange={(e) => { setSelectedSavedAddressId(""); setRecipientPhone(e.target.value); }}
                        placeholder="0901 234 567"
                        className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-slate-900 focus:bg-white"
                      />
                    </div>
                  </div>

                  {/* 2-Level Cascading Selects: Province -> Ward */}
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-slate-700">
                        Tỉnh / Thành phố *
                      </label>
                      <select
                        required
                        value={selectedProvinceCode}
                        onChange={(e) => handleProvinceChange(Number(e.target.value))}
                        className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-2.5 text-sm font-medium text-slate-900 outline-none transition focus:border-slate-900 focus:bg-white"
                      >
                        {provinces.map((p) => (
                          <option key={p.code} value={p.code}>
                            {p.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-slate-700">
                        Phường / Xã *
                      </label>
                      <select
                        required
                        value={selectedWardName}
                        onChange={(e) => { setSelectedSavedAddressId(""); setSelectedWardName(e.target.value); }}
                        disabled={availableWards.length === 0}
                        className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-2.5 text-sm font-medium text-slate-900 outline-none transition focus:border-slate-900 focus:bg-white disabled:opacity-60"
                      >
                        {availableWards.map((w) => (
                          <option key={w.code} value={w.name}>
                            {w.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-700">
                      Địa chỉ chi tiết (Số nhà, tên đường) *
                    </label>
                    <input
                      type="text"
                      required
                      value={streetAddress}
                      onChange={(e) => { setSelectedSavedAddressId(""); setStreetAddress(e.target.value); }}
                      placeholder="VD: Số 103 Nguyễn Tuân, Tòa nhà..."
                      className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-slate-900 focus:bg-white"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-700">
                      Ghi chú cho tài xế (tùy chọn)
                    </label>
                    <input
                      type="text"
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      placeholder="VD: Gọi trước 15 phút, giao giờ hành chính..."
                      className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-slate-900 focus:bg-white"
                    />
                  </div>
                </div>
              </section>

              {/* Step 2: GHTK Shipping Method */}
              <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs">
                <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
                  <div className="flex items-center gap-3">
                    <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-600 text-white">
                      <Truck className="h-4 w-4" />
                    </span>
                    <div>
                      <h2 className="text-sm font-bold text-slate-900">
                        2. Phương thức giao hàng (GHTK)
                      </h2>
                      <p className="text-xs text-slate-500">
                        {shippingQuote
                          ? `Tuyến: ${shippingQuote.pickupLocation} → ${shippingQuote.deliveryLocation}`
                          : "Cước phí được tính trực tiếp từ Giao Hàng Tiết Kiệm"}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleCalculateShipping()}
                    disabled={quoteLoading}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 disabled:opacity-50"
                  >
                    <RefreshCw className={`h-3.5 w-3.5 ${quoteLoading ? "animate-spin" : ""}`} />
                    Tính lại
                  </button>
                </div>

                <div className="space-y-3 p-6">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <button
                      type="button"
                      onClick={() => setTransport("road")}
                      className={`relative flex items-start gap-3 rounded-xl border-2 p-4 text-left transition ${
                        transport === "road"
                          ? "border-slate-900 bg-slate-50/80"
                          : "border-slate-200/80 bg-white hover:border-slate-300"
                      }`}
                    >
                      <span
                        className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                          transport === "road"
                            ? "bg-slate-900 text-white"
                            : "bg-slate-100 text-slate-500"
                        }`}
                      >
                        <Truck className="h-4 w-4" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-bold text-slate-900">Giao tiêu chuẩn (Đường bộ)</p>
                        <p className="mt-0.5 text-xs text-slate-500">
                          GHTK Road · Tiết kiệm chi phí · 2–4 ngày
                        </p>
                      </div>
                      <span
                        className={`mt-1 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                          transport === "road"
                            ? "border-slate-900 bg-slate-900 text-white"
                            : "border-slate-300"
                        }`}
                      >
                        {transport === "road" && <Check className="h-2.5 w-2.5" />}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setTransport("fly")}
                      className={`relative flex items-start gap-3 rounded-xl border-2 p-4 text-left transition ${
                        transport === "fly"
                          ? "border-slate-900 bg-slate-50/80"
                          : "border-slate-200/80 bg-white hover:border-slate-300"
                      }`}
                    >
                      <span
                        className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                          transport === "fly"
                            ? "bg-slate-900 text-white"
                            : "bg-slate-100 text-slate-500"
                        }`}
                      >
                        <Plane className="h-4 w-4" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-bold text-slate-900">Giao nhanh (Đường bay)</p>
                        <p className="mt-0.5 text-xs text-slate-500">
                          GHTK Fly · Ưu tiên liên tỉnh · 1–2 ngày
                        </p>
                      </div>
                      <span
                        className={`mt-1 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                          transport === "fly"
                            ? "border-slate-900 bg-slate-900 text-white"
                            : "border-slate-300"
                        }`}
                      >
                        {transport === "fly" && <Check className="h-2.5 w-2.5" />}
                      </span>
                    </button>
                  </div>

                  {quoteError && <Alert variant="warning">{quoteError}</Alert>}
                </div>
              </section>

              {/* Step 3: Payment Method */}
              <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs">
                <div className="flex items-center gap-3 border-b border-slate-100 px-6 py-4">
                  <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-600 text-white">
                    <QrCode className="h-4 w-4" />
                  </span>
                  <div>
                    <h2 className="text-sm font-bold text-slate-900">3. Phương thức thanh toán</h2>
                    <p className="text-xs text-slate-500">
                      Thanh toán an toàn qua VietQR payOS hoặc tiền mặt khi nhận hàng
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 p-6 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod("PAYOS")}
                    className={`relative flex items-start gap-3 rounded-xl border-2 p-4 text-left transition ${
                      paymentMethod === "PAYOS"
                        ? "border-indigo-600 bg-indigo-50/40"
                        : "border-slate-200/80 bg-white hover:border-slate-300"
                    }`}
                  >
                    <span
                      className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                        paymentMethod === "PAYOS"
                          ? "bg-indigo-600 text-white"
                          : "bg-slate-100 text-slate-500"
                      }`}
                    >
                      <QrCode className="h-4 w-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <p className="text-sm font-bold text-slate-900">VietQR · payOS</p>
                        <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                          Tức thì
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-slate-500">
                        Quét QR mọi ngân hàng, tự động xác nhận đơn
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPaymentMethod("COD")}
                    className={`relative flex items-start gap-3 rounded-xl border-2 p-4 text-left transition ${
                      paymentMethod === "COD"
                        ? "border-slate-900 bg-slate-50/80"
                        : "border-slate-200/80 bg-white hover:border-slate-300"
                    }`}
                  >
                    <span
                      className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                        paymentMethod === "COD"
                          ? "bg-slate-900 text-white"
                          : "bg-slate-100 text-slate-500"
                      }`}
                    >
                      <Banknote className="h-4 w-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-bold text-slate-900">Thanh toán khi nhận (COD)</p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        Kiểm tra hàng rồi trả tiền mặt cho shipper
                      </p>
                    </div>
                  </button>
                </div>
              </section>
            </div>

            {/* Right Column: Sticky Order Summary */}
            <aside className="lg:sticky lg:top-20 lg:col-span-4">
              <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs">
                <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
                  <h2 className="text-sm font-bold text-slate-900">Tóm tắt đơn hàng</h2>
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600">
                    {cart?.totalItems ?? 0} sản phẩm
                  </span>
                </div>

                <div className="space-y-4 p-5">
                  <ul className="max-h-64 divide-y divide-slate-100 overflow-y-auto pr-1">
                    {items.map((item) => (
                      <li key={item.id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                        <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl border border-slate-200/80 bg-slate-100">
                          {item.imageUrl ? (
                            <img
                              src={item.imageUrl}
                              alt={item.productName}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center text-slate-300">
                              <Package className="h-5 w-5" />
                            </div>
                          )}
                          <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-slate-900 px-1 text-[10px] font-bold text-white">
                            {item.quantity}
                          </span>
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-semibold text-slate-900">
                            {item.productName}
                          </p>
                          <p className="font-mono text-[11px] text-slate-400">{item.productSku}</p>
                        </div>
                        <span className="text-xs font-bold text-slate-900 tabular-nums whitespace-nowrap">
                          {formatCurrencyVND(item.lineTotal)}
                        </span>
                      </li>
                    ))}
                  </ul>

                  {/* Breakdown */}
                  <div className="space-y-2.5 border-t border-slate-100 pt-4 text-xs">
                    <div className="flex justify-between text-slate-600">
                      <span>Tạm tính tiền hàng</span>
                      <span className="font-semibold text-slate-900 tabular-nums">
                        {formatCurrencyVND(subtotal)}
                      </span>
                    </div>

                    <div className="flex justify-between text-slate-600">
                      <span>Phí vận chuyển GHTK</span>
                      <span className="font-semibold text-slate-900 tabular-nums">
                        {quoteLoading ? "Đang tính..." : formatCurrencyVND(shippingFee)}
                      </span>
                    </div>

                    {shippingQuote && (
                      <div className="space-y-1 rounded-xl border border-slate-100 bg-slate-50/90 px-3 py-2.5 text-[11px] text-slate-600">
                        <div className="flex justify-between">
                          <span>Cước chính ({shippingQuote.weightGrams}g)</span>
                          <span className="tabular-nums">
                            {formatCurrencyVND(shippingQuote.shipFeeOnly)}
                          </span>
                        </div>
                        {shippingQuote.insuranceFee > 0 && (
                          <div className="flex justify-between">
                            <span>Phí bảo hiểm khai giá</span>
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
                      </div>
                    )}

                    <div className="flex items-baseline justify-between border-t border-slate-100 pt-3">
                      <span className="text-sm font-bold text-slate-900">Tổng thanh toán</span>
                      <span className="text-xl font-extrabold tracking-tight text-slate-900 tabular-nums">
                        {formatCurrencyVND(grandTotal)}
                      </span>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={submitting || quoteLoading}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-slate-800 disabled:opacity-60"
                  >
                    {paymentMethod === "PAYOS" ? (
                      <QrCode className="h-4 w-4" />
                    ) : (
                      <CheckCircle2 className="h-4 w-4" />
                    )}
                    {submitting
                      ? "Đang tạo đơn hàng..."
                      : paymentMethod === "PAYOS"
                        ? "Đặt hàng & Tạo mã VietQR"
                        : "Xác nhận đặt hàng (COD)"}
                  </button>

                  <p className="flex items-center justify-center gap-1.5 text-[11px] text-slate-400">
                    <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                    Giao dịch bảo mật · Cước GHTK minh bạch
                  </p>
                </div>
              </div>
            </aside>
          </form>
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
