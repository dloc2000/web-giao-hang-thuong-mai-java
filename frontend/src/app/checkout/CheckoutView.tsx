"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, CheckCircle2, ShoppingCart } from "lucide-react";
import { AppHeader } from "@/components/layout/AppHeader";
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
import type { CartResponse } from "@/types/api";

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
  const [shippingAddress, setShippingAddress] = useState("");
  const [note, setNote] = useState("");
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

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const token = getStoredAccessToken();
    if (!token) {
      setSubmitError("Vui lòng đăng nhập để đặt hàng.");
      return;
    }

    setSubmitting(true);
    setSubmitError(null);
    try {
      const response = await checkoutOrder(
        {
          recipientName: recipientName.trim(),
          recipientPhone: recipientPhone.trim(),
          shippingAddress: shippingAddress.trim(),
          note: note.trim() || undefined,
        },
        token
      );
      notifyCartUpdated();
      toast.push({
        variant: "success",
        title: "Đặt hàng thành công!",
        description: response.data
          ? `Mã đơn: ${response.data.orderCode} (PENDING)`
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
            Khi bấm đặt hàng, hệ thống sẽ trừ tồn kho tự động và tạo đơn trạng thái <strong className="text-brand-700">PENDING</strong>.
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
                <CardTitle>Thông tin người nhận</CardTitle>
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
                  <Textarea
                    label="Địa chỉ giao hàng"
                    required
                    rows={3}
                    placeholder="Số nhà, đường, phường/xã, quận/huyện, tỉnh/thành..."
                    value={shippingAddress}
                    onChange={(e) => setShippingAddress(e.target.value)}
                  />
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
                    leftIcon={<CheckCircle2 className="h-4 w-4" />}
                  >
                    Xác nhận đặt hàng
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
                    <span className="tabular-nums">{formatCurrencyVND(cart?.totalAmount ?? 0)}</span>
                  </div>
                  <div className="flex justify-between text-ink-secondary">
                    <span>Phí vận chuyển</span>
                    <span className="tabular-nums">0 ₫</span>
                  </div>
                  <div className="flex justify-between border-t border-border pt-2 text-base font-bold text-ink">
                    <span>Tổng cộng</span>
                    <span className="text-brand-700 tabular-nums">
                      {formatCurrencyVND(cart?.totalAmount ?? 0)}
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </main>
    </div>
  );
}
