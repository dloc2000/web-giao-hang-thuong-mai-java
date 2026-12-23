"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Minus, Plus, ShoppingCart, Trash2 } from "lucide-react";
import { AppHeader } from "@/components/layout/AppHeader";
import {
  Alert,
  Badge,
  Breadcrumb,
  Button,
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
  EmptyState,
  Modal,
  Skeleton,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableHeader,
  TableRow,
  useToast,
} from "@/components/ui";
import { extractApiErrorMessage, getStoredAccessToken } from "@/lib/auth";
import {
  clearCart,
  fetchCart,
  notifyCartUpdated,
  removeCartItem,
  updateCartItemQuantity,
} from "@/lib/cart-api";
import { formatCurrencyVND } from "@/lib/format";
import type { CartItemResponse, CartResponse } from "@/types/api";

export function CartView() {
  const toast = useToast();
  const [cart, setCart] = useState<CartResponse | null>(null);
  const [isLoggedIn, setIsLoggedIn] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyItemId, setBusyItemId] = useState<string | null>(null);
  const [clearModalOpen, setClearModalOpen] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [authVersion, setAuthVersion] = useState(0);

  const loadCart = useCallback(async () => {
    const token = getStoredAccessToken();
    if (!token) {
      setIsLoggedIn(false);
      setCart(null);
      setLoading(false);
      return;
    }

    setIsLoggedIn(true);
    setLoading(true);
    setError(null);
    try {
      const response = await fetchCart(token);
      setCart(response.data ?? null);
    } catch (err) {
      setError(extractApiErrorMessage(err, "Không thể tải giỏ hàng"));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadCart();
  }, [loadCart, authVersion]);

  async function handleChangeQuantity(item: CartItemResponse, nextQuantity: number) {
    if (nextQuantity < 1) return;
    const token = getStoredAccessToken();
    if (!token) return;

    setBusyItemId(item.id);
    try {
      const response = await updateCartItemQuantity(item.id, { quantity: nextQuantity }, token);
      if (response.data) {
        setCart(response.data);
        notifyCartUpdated();
      }
    } catch (err) {
      toast.push({
        variant: "error",
        title: "Không thể cập nhật số lượng",
        description: extractApiErrorMessage(err),
      });
    } finally {
      setBusyItemId(null);
    }
  }

  async function handleRemoveItem(item: CartItemResponse) {
    const token = getStoredAccessToken();
    if (!token) return;

    setBusyItemId(item.id);
    try {
      const response = await removeCartItem(item.id, token);
      if (response.data) {
        setCart(response.data);
        notifyCartUpdated();
        toast.push({ variant: "info", title: "Đã xóa khỏi giỏ hàng", description: item.productName });
      }
    } catch (err) {
      toast.push({
        variant: "error",
        title: "Không thể xóa sản phẩm",
        description: extractApiErrorMessage(err),
      });
    } finally {
      setBusyItemId(null);
    }
  }

  async function handleClearCart() {
    const token = getStoredAccessToken();
    if (!token) return;

    setClearing(true);
    try {
      const response = await clearCart(token);
      setCart(response.data ?? null);
      notifyCartUpdated();
      setClearModalOpen(false);
      toast.push({ variant: "info", title: "Đã xóa toàn bộ giỏ hàng" });
    } catch (err) {
      toast.push({
        variant: "error",
        title: "Không thể xóa giỏ hàng",
        description: extractApiErrorMessage(err),
      });
    } finally {
      setClearing(false);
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
              { label: "Giỏ hàng" },
            ]}
          />
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold tracking-[-0.02em] text-ink">Giỏ hàng của bạn</h1>
              <p className="mt-1 text-sm text-ink-secondary">
                {cart && cart.totalItems > 0
                  ? `Đang có ${cart.totalItems} sản phẩm trong giỏ.`
                  : "Kiểm tra số lượng trước khi tiến hành đặt hàng."}
              </p>
            </div>
            {items.length > 0 && (
              <Button
                variant="outline"
                size="sm"
                className="text-danger hover:border-danger hover:bg-danger-bg"
                leftIcon={<Trash2 className="h-3.5 w-3.5" />}
                onClick={() => setClearModalOpen(true)}
              >
                Xóa tất cả
              </Button>
            )}
          </div>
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
            description="Bạn cần đăng nhập ở góc phải trên để xem và quản lý giỏ hàng của mình."
            action={
              <Link href="/">
                <Button variant="outline" size="sm">
                  Quay lại cửa hàng
                </Button>
              </Link>
            }
          />
        ) : loading ? (
          <Card>
            <CardContent className="space-y-3">
              <Skeleton className="h-8 w-full" />
              <Skeleton className="h-14 w-full" />
              <Skeleton className="h-14 w-full" />
            </CardContent>
          </Card>
        ) : items.length === 0 ? (
          <EmptyState
            icon={<ShoppingCart className="h-5 w-5" aria-hidden="true" />}
            title="Giỏ hàng đang trống"
            description="Thêm sản phẩm yêu thích từ cửa hàng để bắt đầu đặt hàng."
            action={
              <Link href="/">
                <Button size="sm">Khám phá sản phẩm</Button>
              </Link>
            }
          />
        ) : (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <div className="lg:col-span-2">
              <TableContainer>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Sản phẩm</TableHead>
                      <TableHead className="text-right">Đơn giá</TableHead>
                      <TableHead className="text-center">Số lượng</TableHead>
                      <TableHead className="text-right">Thành tiền</TableHead>
                      <TableHead className="text-right">Xóa</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {items.map((item) => {
                      const busy = busyItemId === item.id;
                      return (
                        <TableRow key={item.id}>
                          <TableCell>
                            <div className="font-medium text-ink">{item.productName}</div>
                            <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-ink-muted">
                              <span className="font-medium text-brand-700">{item.productSku}</span>
                              <span>· Kho còn {item.availableStock}</span>
                              {!item.productActive && <Badge variant="danger">Ngừng bán</Badge>}
                            </div>
                          </TableCell>
                          <TableCell className="text-right whitespace-nowrap">
                            {formatCurrencyVND(item.unitPrice)}
                          </TableCell>
                          <TableCell className="whitespace-nowrap">
                            <div className="inline-flex items-center justify-center gap-1 rounded-sm border border-border bg-surface p-0.5">
                              <button
                                type="button"
                                aria-label="Giảm số lượng"
                                disabled={busy || item.quantity <= 1}
                                onClick={() => void handleChangeQuantity(item, item.quantity - 1)}
                                className="inline-flex h-7 w-7 items-center justify-center rounded-xs text-ink hover:bg-surface-muted disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                              >
                                <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                              </button>
                              <span className="min-w-8 text-center text-sm font-medium tabular-nums">
                                {item.quantity}
                              </span>
                              <button
                                type="button"
                                aria-label="Tăng số lượng"
                                disabled={busy || item.quantity >= item.availableStock}
                                onClick={() => void handleChangeQuantity(item, item.quantity + 1)}
                                className="inline-flex h-7 w-7 items-center justify-center rounded-xs text-ink hover:bg-surface-muted disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                              >
                                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                              </button>
                            </div>
                          </TableCell>
                          <TableCell className="text-right font-semibold text-brand-700 whitespace-nowrap">
                            {formatCurrencyVND(item.lineTotal)}
                          </TableCell>
                          <TableCell className="text-right">
                            <Button
                              variant="ghost"
                              size="icon"
                              aria-label={`Xóa ${item.productName}`}
                              disabled={busy}
                              className="h-8 w-8 text-danger hover:bg-danger-bg hover:text-danger"
                              onClick={() => void handleRemoveItem(item)}
                            >
                              <Trash2 className="h-4 w-4" aria-hidden="true" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </TableContainer>
            </div>

            <div>
              <Card accent>
                <CardHeader>
                  <CardTitle>Tóm tắt đơn hàng</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3 text-sm">
                  <div className="flex items-center justify-between text-ink-secondary">
                    <span>Số lượng sản phẩm</span>
                    <span className="font-medium text-ink tabular-nums">{cart?.totalItems ?? 0}</span>
                  </div>
                  <div className="flex items-center justify-between text-ink-secondary">
                    <span>Phí vận chuyển</span>
                    <span className="text-xs text-ink-muted">Tính khi giao vận</span>
                  </div>
                  <div className="flex items-center justify-between border-t border-border pt-3 text-base font-bold text-ink">
                    <span>Tạm tính</span>
                    <span className="text-brand-700 tabular-nums">
                      {formatCurrencyVND(cart?.totalAmount ?? 0)}
                    </span>
                  </div>
                </CardContent>
                <CardFooter className="flex-col items-stretch gap-2">
                  <Link href="/checkout" className="w-full">
                    <Button fullWidth rightIcon={<ArrowRight className="h-4 w-4" />}>
                      Tiến hành đặt hàng
                    </Button>
                  </Link>
                  <Link href="/" className="w-full">
                    <Button fullWidth variant="outline" size="sm">
                      Tiếp tục mua sắm
                    </Button>
                  </Link>
                </CardFooter>
              </Card>
            </div>
          </div>
        )}
      </main>

      <Modal
        open={clearModalOpen}
        onClose={() => setClearModalOpen(false)}
        title="Xóa toàn bộ giỏ hàng"
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => setClearModalOpen(false)}>
              Hủy
            </Button>
            <Button variant="danger" loading={clearing} onClick={() => void handleClearCart()}>
              Xác nhận xóa
            </Button>
          </>
        }
      >
        <p className="text-sm text-ink-secondary leading-6">
          Bạn có chắc muốn xóa tất cả {items.length} mặt hàng khỏi giỏ hàng hiện tại?
        </p>
      </Modal>
    </div>
  );
}
