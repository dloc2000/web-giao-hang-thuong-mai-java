"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Eye, MessageSquarePlus, PackageCheck, QrCode, Store, User } from "lucide-react";
import { AppHeader } from "@/components/layout/AppHeader";
import { PayOsQrModal } from "@/components/payment/PayOsQrModal";
import {
  Alert,
  Badge,
  type BadgeVariant,
  Breadcrumb,
  Button,
  Card,
  CardContent,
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
import { extractApiErrorMessage, getStoredAccessToken } from "@/lib/auth";
import { formatCurrencyVND, formatDateTimeVI } from "@/lib/format";
import { fetchMyOrders } from "@/lib/order-api";
import { createPayOsPayment } from "@/lib/payment-api";
import { createTicket } from "@/lib/support-api";
import type { OrderResponse, OrderStatus, PaymentResponse, TicketPriority } from "@/types/api";

const STATUS_BADGE: Record<OrderStatus, { variant: BadgeVariant; label: string }> = {
  PENDING: { variant: "warning", label: "Chờ xử lý" },
  PROCESSING: { variant: "brand", label: "Đang xử lý" },
  SHIPPING: { variant: "info", label: "Đang giao" },
  DELIVERED: { variant: "success", label: "Đã giao" },
  CANCELLED: { variant: "danger", label: "Đã hủy" },
  ON_HOLD: { variant: "neutral", label: "Tạm giữ" },
  RETURNED: { variant: "danger", label: "Hoàn hàng" },
};

export function OrdersView() {
  const toast = useToast();
  const [orders, setOrders] = useState<OrderResponse[]>([]);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);
  const [isLoggedIn, setIsLoggedIn] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedOrder, setSelectedOrder] = useState<OrderResponse | null>(null);
  const [activePayment, setActivePayment] = useState<PaymentResponse | null>(null);
  const [creatingQrOrderId, setCreatingQrOrderId] = useState<string | null>(null);
  const [ticketOrder, setTicketOrder] = useState<OrderResponse | null>(null);
  const [ticketSubject, setTicketSubject] = useState("");
  const [ticketDesc, setTicketDesc] = useState("");
  const [ticketPriority, setTicketPriority] = useState<TicketPriority>("MEDIUM");
  const [ticketSubmitting, setTicketSubmitting] = useState(false);
  const [ticketError, setTicketError] = useState<string | null>(null);
  const [authVersion, setAuthVersion] = useState(0);

  const loadOrders = useCallback(async () => {
    const token = getStoredAccessToken();
    if (!token) {
      setIsLoggedIn(false);
      setOrders([]);
      setLoading(false);
      return;
    }

    setIsLoggedIn(true);
    setLoading(true);
    setError(null);
    try {
      const response = await fetchMyOrders(page, 10, token);
      const data = response.data;
      setOrders(data?.items ?? []);
      setTotalPages(data?.totalPages ?? 0);
      setTotalElements(data?.totalElements ?? 0);
    } catch (err) {
      setError(extractApiErrorMessage(err, "Không thể tải danh sách đơn hàng"));
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    void loadOrders();
  }, [loadOrders, authVersion]);

  async function handleOpenPayOsQr(order: OrderResponse) {
    const token = getStoredAccessToken();
    if (!token) return;
    setCreatingQrOrderId(order.id);
    setError(null);
    try {
      const res = await createPayOsPayment(order.id, token);
      if (res.data) {
        setActivePayment(res.data);
      }
    } catch (err) {
      setError(extractApiErrorMessage(err, "Không thể tạo mã QR thanh toán payOS"));
    } finally {
      setCreatingQrOrderId(null);
    }
  }

  async function handleCreateTicket(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!ticketOrder) return;
    const token = getStoredAccessToken();
    if (!token) return;

    setTicketSubmitting(true);
    setTicketError(null);
    try {
      const response = await createTicket(
        {
          orderId: ticketOrder.id,
          subject: ticketSubject.trim(),
          description: ticketDesc.trim(),
          priority: ticketPriority,
        },
        token
      );
      toast.push({
        variant: "success",
        title: "Đã gửi yêu cầu hỗ trợ",
        description: response.data ? `Mã ticket: ${response.data.ticketCode}` : undefined,
      });
      setTicketOrder(null);
      setTicketSubject("");
      setTicketDesc("");
      setTicketPriority("MEDIUM");
    } catch (err) {
      setTicketError(extractApiErrorMessage(err));
    } finally {
      setTicketSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-canvas">
      <AppHeader onAuthChange={() => setAuthVersion((v) => v + 1)} />

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
        <div className="space-y-2">
          <Breadcrumb
            items={[
              { label: "Cửa hàng", href: "/" },
              { label: "Hồ sơ", href: "/profile" },
              { label: "Đơn hàng của tôi" },
            ]}
          />
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold tracking-[-0.02em] text-ink">Đơn hàng của tôi</h1>
              <p className="mt-1 text-sm text-ink-secondary">
                Theo dõi các đơn hàng đã tạo từ giỏ hàng.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Link href="/profile">
                <Button variant="outline" size="sm" leftIcon={<User className="h-3.5 w-3.5" />}>
                  Về hồ sơ
                </Button>
              </Link>
              <Link href="/">
                <Button variant="secondary" size="sm" leftIcon={<Store className="h-3.5 w-3.5" />}>
                  Về cửa hàng
                </Button>
              </Link>
            </div>
          </div>
        </div>

        {error && (
          <Alert variant="danger" title="Lỗi tải đơn hàng">
            {error}
          </Alert>
        )}

        {isLoggedIn === false ? (
          <EmptyState
            icon={<PackageCheck className="h-5 w-5" aria-hidden="true" />}
            title="Vui lòng đăng nhập"
            description="Đăng nhập để xem lịch sử đơn hàng của bạn."
          />
        ) : loading ? (
          <Card>
            <CardContent className="space-y-3">
              <Skeleton className="h-8 w-full" />
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
            </CardContent>
          </Card>
        ) : orders.length === 0 ? (
          <EmptyState
            icon={<PackageCheck className="h-5 w-5" aria-hidden="true" />}
            title="Bạn chưa có đơn hàng nào"
            description="Thêm sản phẩm vào giỏ hàng và tiến hành đặt hàng để theo dõi tại đây."
            action={
              <Link href="/">
                <Button size="sm">Mua sắm ngay</Button>
              </Link>
            }
          />
        ) : (
          <>
            <TableContainer>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Mã đơn</TableHead>
                    <TableHead>Ngày đặt</TableHead>
                    <TableHead>Người nhận</TableHead>
                    <TableHead className="text-right">Số món</TableHead>
                    <TableHead className="text-right">Tổng tiền</TableHead>
                    <TableHead>Trạng thái</TableHead>
                    <TableHead className="text-right">Chi tiết</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {orders.map((order) => {
                    const statusInfo = STATUS_BADGE[order.status];
                    const itemCount = order.items.reduce((sum, i) => sum + i.quantity, 0);
                    return (
                      <TableRow key={order.id}>
                        <TableCell className="font-semibold text-brand-700 whitespace-nowrap">
                          {order.orderCode}
                        </TableCell>
                        <TableCell className="text-xs text-ink-muted whitespace-nowrap">
                          {formatDateTimeVI(order.createdAt)}
                        </TableCell>
                        <TableCell>
                          <div className="font-medium text-ink">{order.recipientName}</div>
                          <div className="text-xs text-ink-muted">{order.recipientPhone}</div>
                        </TableCell>
                        <TableCell className="text-right tabular-nums">{itemCount}</TableCell>
                        <TableCell className="text-right font-semibold whitespace-nowrap tabular-nums">
                          {formatCurrencyVND(order.totalAmount)}
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <Badge variant={statusInfo.variant} dot>
                              {statusInfo.label}
                            </Badge>
                            {order.paymentStatus === "PAID" ? (
                              <Badge variant="success">Đã thanh toán</Badge>
                            ) : order.paymentMethod === "PAYOS" ? (
                              <Badge variant="warning">Chờ VietQR</Badge>
                            ) : (
                              <Badge variant="neutral">COD</Badge>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            {order.paymentStatus !== "PAID" && order.status === "PENDING" && (
                              <Button
                                variant="outline"
                                size="sm"
                                loading={creatingQrOrderId === order.id}
                                leftIcon={<QrCode className="h-3.5 w-3.5" />}
                                onClick={() => void handleOpenPayOsQr(order)}
                              >
                                Quét QR
                              </Button>
                            )}
                            <Button
                              variant="ghost"
                              size="sm"
                              leftIcon={<MessageSquarePlus className="h-3.5 w-3.5" />}
                              onClick={() => {
                                setTicketOrder(order);
                                setTicketError(null);
                              }}
                            >
                              Khiếu nại
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              leftIcon={<Eye className="h-3.5 w-3.5" />}
                              onClick={() => setSelectedOrder(order)}
                            >
                              Xem
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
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
      </main>

      <Modal
        open={Boolean(selectedOrder)}
        onClose={() => setSelectedOrder(null)}
        title={selectedOrder ? `Chi tiết đơn ${selectedOrder.orderCode}` : "Chi tiết đơn hàng"}
        size="lg"
        footer={
          <Button variant="outline" onClick={() => setSelectedOrder(null)}>
            Đóng
          </Button>
        }
      >
        {selectedOrder && (
          <div className="space-y-4 text-sm">
            <div className="grid grid-cols-1 gap-3 rounded-sm border border-border bg-surface-muted/50 p-4 sm:grid-cols-2">
              <div>
                <p className="text-xs text-ink-muted">Người nhận</p>
                <p className="font-medium text-ink">{selectedOrder.recipientName}</p>
                <p className="text-xs text-ink-secondary">{selectedOrder.recipientPhone}</p>
              </div>
              <div>
                <p className="text-xs text-ink-muted">Trạng thái</p>
                <div className="mt-1">
                  <Badge variant={STATUS_BADGE[selectedOrder.status].variant} dot>
                    {STATUS_BADGE[selectedOrder.status].label}
                  </Badge>
                </div>
              </div>
              <div className="sm:col-span-2">
                <p className="text-xs text-ink-muted">Địa chỉ giao hàng</p>
                <p className="text-ink">{selectedOrder.shippingAddress}</p>
                {selectedOrder.note && (
                  <p className="mt-1 text-xs text-ink-secondary">Ghi chú: {selectedOrder.note}</p>
                )}
              </div>
            </div>

            <TableContainer>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>SKU</TableHead>
                    <TableHead>Sản phẩm</TableHead>
                    <TableHead className="text-right">Đơn giá</TableHead>
                    <TableHead className="text-right">SL</TableHead>
                    <TableHead className="text-right">Thành tiền</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {selectedOrder.items.map((item) => (
                    <TableRow key={item.id}>
                      <TableCell className="text-xs font-medium text-brand-700">
                        {item.productSku}
                      </TableCell>
                      <TableCell className="font-medium">{item.productName}</TableCell>
                      <TableCell className="text-right whitespace-nowrap">
                        {formatCurrencyVND(item.unitPrice)}
                      </TableCell>
                      <TableCell className="text-right">{item.quantity}</TableCell>
                      <TableCell className="text-right font-semibold whitespace-nowrap">
                        {formatCurrencyVND(item.lineTotal)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>

            <div className="flex justify-end">
              <div className="w-full max-w-xs space-y-1.5 text-sm">
                <div className="flex justify-between text-ink-secondary">
                  <span>Tạm tính</span>
                  <span>{formatCurrencyVND(selectedOrder.subtotalAmount)}</span>
                </div>
                <div className="flex justify-between text-ink-secondary">
                  <span>Phí vận chuyển</span>
                  <span>{formatCurrencyVND(selectedOrder.shippingFee)}</span>
                </div>
                <div className="flex justify-between border-t border-border pt-1.5 text-base font-bold text-ink">
                  <span>Tổng cộng</span>
                  <span className="text-brand-700">{formatCurrencyVND(selectedOrder.totalAmount)}</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </Modal>

      <PayOsQrModal
        payment={activePayment}
        onClose={() => {
          setActivePayment(null);
          void loadOrders();
        }}
        onPaid={() => {
          void loadOrders();
        }}
      />

      <Modal
        open={Boolean(ticketOrder)}
        onClose={() => setTicketOrder(null)}
        title="Gửi ticket / khiếu nại đơn hàng"
        description={ticketOrder ? `Gắn với mã đơn ${ticketOrder.orderCode}` : undefined}
        footer={
          <>
            <Button variant="outline" onClick={() => setTicketOrder(null)}>
              Hủy
            </Button>
            <Button type="submit" form="create-ticket-form" loading={ticketSubmitting}>
              Gửi yêu cầu
            </Button>
          </>
        }
      >
        <form id="create-ticket-form" onSubmit={handleCreateTicket} className="space-y-4">
          {ticketError && <Alert variant="danger">{ticketError}</Alert>}
          <Input
            label="Tiêu đề"
            required
            placeholder="Ví dụ: Hàng giao thiếu phụ kiện"
            value={ticketSubject}
            onChange={(e) => setTicketSubject(e.target.value)}
          />
          <Select
            label="Mức độ ưu tiên"
            value={ticketPriority}
            onChange={(e) => setTicketPriority(e.target.value as TicketPriority)}
            options={[
              { label: "Thấp (LOW)", value: "LOW" },
              { label: "Trung bình (MEDIUM)", value: "MEDIUM" },
              { label: "Cao (HIGH)", value: "HIGH" },
            ]}
          />
          <Textarea
            label="Mô tả chi tiết"
            required
            rows={4}
            placeholder="Mô tả cụ thể vấn đề bạn gặp phải..."
            value={ticketDesc}
            onChange={(e) => setTicketDesc(e.target.value)}
          />
        </form>
      </Modal>
    </div>
  );
}
