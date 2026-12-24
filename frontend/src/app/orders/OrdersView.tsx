"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Check,
  Clock,
  Eye,
  MapPin,
  MessageSquarePlus,
  Package,
  PackageCheck,
  QrCode,
  Store,
  Truck,
  User,
} from "lucide-react";
import { AppHeader } from "@/components/layout/AppHeader";
import { PayOsQrModal } from "@/components/payment/PayOsQrModal";
import {
  Alert,
  Badge,
  type BadgeVariant,
  Breadcrumb,
  Button,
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

const STATUS_BADGE: Record<OrderStatus, { variant: BadgeVariant; label: string; step: number }> = {
  PENDING: { variant: "warning", label: "Chờ xử lý", step: 1 },
  PROCESSING: { variant: "brand", label: "Đang đóng gói", step: 2 },
  SHIPPING: { variant: "info", label: "Đang giao hàng", step: 3 },
  DELIVERED: { variant: "success", label: "Đã giao thành công", step: 4 },
  CANCELLED: { variant: "danger", label: "Đã hủy", step: 0 },
  ON_HOLD: { variant: "neutral", label: "Tạm giữ", step: 1 },
  RETURNED: { variant: "danger", label: "Hoàn hàng", step: 0 },
};

const DELIVERY_STEPS = [
  { step: 1, label: "Đặt hàng" },
  { step: 2, label: "Đóng gói" },
  { step: 3, label: "Đang giao" },
  { step: 4, label: "Hoàn tất" },
];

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
    <div className="min-h-screen bg-[#F8FAFC]">
      <AppHeader onAuthChange={() => setAuthVersion((v) => v + 1)} />

      <main className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6">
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
              <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                Đơn hàng & Tiến độ giao hàng
              </h1>
              <p className="mt-1 text-sm text-slate-500">
                Theo dõi trạng thái vận chuyển GHTK, thanh toán VietQR và lịch sử mua sắm của bạn.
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
            description="Đăng nhập để theo dõi lịch sử đơn hàng và trạng thái giao hàng."
          />
        ) : loading ? (
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-44 w-full rounded-2xl" />
            ))}
          </div>
        ) : orders.length === 0 ? (
          <EmptyState
            icon={<PackageCheck className="h-5 w-5" aria-hidden="true" />}
            title="Bạn chưa có đơn hàng nào"
            description="Thêm sản phẩm vào giỏ hàng và tiến hành đặt hàng để theo dõi hành trình giao hàng tại đây."
            action={
              <Link href="/">
                <Button size="sm">Mua sắm ngay</Button>
              </Link>
            }
          />
        ) : (
          <>
            <div className="space-y-4">
              {orders.map((order) => {
                const statusInfo = STATUS_BADGE[order.status];
                const itemCount = order.items.reduce((sum, i) => sum + i.quantity, 0);
                const isCancelled = order.status === "CANCELLED" || order.status === "RETURNED";

                return (
                  <article
                    key={order.id}
                    className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs transition hover:border-slate-300"
                  >
                    {/* Card Header */}
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 bg-slate-50/60 px-5 py-3.5">
                      <div className="flex flex-wrap items-center gap-3">
                        <span className="font-mono text-sm font-bold text-slate-900">
                          {order.orderCode}
                        </span>
                        <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                          <Clock className="h-3.5 w-3.5" />
                          {formatDateTimeVI(order.createdAt)}
                        </span>
                      </div>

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
                    </div>

                    {/* Delivery Progress Stepper */}
                    {!isCancelled && (
                      <div className="border-b border-slate-100 px-5 py-3.5">
                        <div className="grid grid-cols-4 gap-2">
                          {DELIVERY_STEPS.map((s) => {
                            const done = statusInfo.step >= s.step;
                            return (
                              <div key={s.step} className="flex items-center gap-2">
                                <span
                                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${
                                    done
                                      ? "bg-emerald-600 text-white"
                                      : "border border-slate-200 bg-slate-50 text-slate-400"
                                  }`}
                                >
                                  {done ? <Check className="h-3.5 w-3.5" /> : s.step}
                                </span>
                                <span
                                  className={`truncate text-xs font-semibold ${
                                    done ? "text-slate-900" : "text-slate-400"
                                  }`}
                                >
                                  {s.label}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* Body */}
                    <div className="grid grid-cols-1 gap-4 px-5 py-4 md:grid-cols-12 md:items-center">
                      <div className="space-y-1.5 md:col-span-6">
                        <div className="flex items-center gap-2 text-xs font-semibold text-slate-800">
                          <Package className="h-3.5 w-3.5 text-slate-400" />
                          <span className="truncate">
                            {order.items[0]?.productName}
                            {order.items.length > 1 ? ` (+${order.items.length - 1} sản phẩm khác)` : ""}
                          </span>
                          <span className="text-slate-400">· {itemCount} món</span>
                        </div>
                        <p className="flex items-start gap-2 text-xs text-slate-500">
                          <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                          <span>
                            <strong className="text-slate-700">{order.recipientName}</strong> ({order.recipientPhone}) —{" "}
                            {order.shippingAddress}
                          </span>
                        </p>
                      </div>

                      <div className="flex items-center justify-between gap-4 border-t border-slate-100 pt-3 md:col-span-6 md:justify-end md:border-t-0 md:pt-0">
                        <div className="text-left md:text-right">
                          <p className="text-[11px] text-slate-400">
                            Ship GHTK: {formatCurrencyVND(order.shippingFee)}
                          </p>
                          <p className="text-base font-extrabold text-slate-900 tabular-nums">
                            {formatCurrencyVND(order.totalAmount)}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5">
                          {order.paymentStatus !== "PAID" && order.status === "PENDING" && (
                            <Button
                              size="sm"
                              loading={creatingQrOrderId === order.id}
                              leftIcon={<QrCode className="h-3.5 w-3.5" />}
                              onClick={() => void handleOpenPayOsQr(order)}
                            >
                              Quét QR
                            </Button>
                          )}
                          <Button
                            variant="outline"
                            size="sm"
                            leftIcon={<Eye className="h-3.5 w-3.5" />}
                            onClick={() => setSelectedOrder(order)}
                          >
                            Chi tiết
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            leftIcon={<MessageSquarePlus className="h-3.5 w-3.5" />}
                            onClick={() => {
                              setTicketOrder(order);
                              setTicketError(null);
                            }}
                          >
                            Hỗ trợ
                          </Button>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>

            <Pagination
              page={page}
              totalPages={totalPages}
              totalElements={totalElements}
              onPageChange={setPage}
            />
          </>
        )}
      </main>

      {/* Order Detail Modal */}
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
          <div className="max-h-[75vh] space-y-4 overflow-y-auto pr-1 text-sm">
            <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:grid-cols-2">
              <div>
                <p className="text-xs text-slate-500">Người nhận</p>
                <p className="font-semibold text-slate-900">{selectedOrder.recipientName}</p>
                <p className="text-xs text-slate-600">{selectedOrder.recipientPhone}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Vận chuyển & Thanh toán</p>
                <div className="mt-1 flex flex-wrap gap-1.5">
                  <Badge variant={STATUS_BADGE[selectedOrder.status].variant} dot>
                    {STATUS_BADGE[selectedOrder.status].label}
                  </Badge>
                  <Badge variant={selectedOrder.paymentStatus === "PAID" ? "success" : "neutral"}>
                    {selectedOrder.paymentMethod ?? "COD"} · {selectedOrder.paymentStatus ?? "UNPAID"}
                  </Badge>
                </div>
              </div>
              {selectedOrder.assignedShipperName && (
                <div className="rounded-lg border border-emerald-200 bg-emerald-50/60 p-3 sm:col-span-2">
                  <p className="flex items-center gap-1.5 text-xs font-semibold text-emerald-800">
                    <Truck className="h-3.5 w-3.5" /> Shipper phụ trách
                  </p>
                  <p className="mt-1 font-semibold text-slate-900">{selectedOrder.assignedShipperName}</p>
                  <p className="mt-0.5 text-xs text-slate-600">SĐT: {selectedOrder.assignedShipperPhone || "Chưa cập nhật"}</p>
                </div>
              )}
              <div className="sm:col-span-2">
                <p className="flex items-center gap-1.5 text-xs text-slate-500">
                  <Truck className="h-3.5 w-3.5" />
                  Địa chỉ giao hàng
                </p>
                <p className="mt-0.5 text-slate-900">{selectedOrder.shippingAddress}</p>
                {selectedOrder.note && (
                  <p className="mt-1 text-xs text-slate-500">Ghi chú: {selectedOrder.note}</p>
                )}
              </div>
              <div className="border-t border-slate-200 pt-3 sm:col-span-2">
                <OrderJourney order={selectedOrder} />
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
                      <TableCell className="font-mono text-xs font-medium text-brand-700">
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
                <div className="flex justify-between text-slate-600">
                  <span>Tạm tính</span>
                  <span>{formatCurrencyVND(selectedOrder.subtotalAmount)}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Phí vận chuyển (GHTK)</span>
                  <span>{formatCurrencyVND(selectedOrder.shippingFee)}</span>
                </div>
                <div className="flex justify-between border-t border-slate-200 pt-1.5 text-base font-bold text-slate-900">
                  <span>Tổng cộng</span>
                  <span>{formatCurrencyVND(selectedOrder.totalAmount)}</span>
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

      {/* Ticket / Support Modal */}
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

function OrderJourney({ order }: { order: OrderResponse }) {
  const isCancelled = order.status === "CANCELLED" || order.status === "RETURNED";
  const currentStep = STATUS_BADGE[order.status].step;
  const endLabel = order.status === "RETURNED" ? "Hoàn hàng" : "Đã hủy";
  const progressWidth = `${Math.max(0, ((currentStep - 1) / (DELIVERY_STEPS.length - 1)) * 75)}%`;

  return (
    <div aria-label="Hành trình đơn hàng">
      <div className="mb-3 flex items-center justify-between gap-2"><h3 className="text-xs font-bold text-slate-800">Hành trình đơn hàng</h3><span className="text-[11px] text-slate-500">{formatDateTimeVI(order.updatedAt)}</span></div>
      {isCancelled ? <ol className="relative grid grid-cols-2 gap-3 pt-1">
        <span className="absolute left-1/4 right-1/4 top-[14px] h-0.5 bg-red-200" aria-hidden="true" />
        <li className="relative z-10 flex flex-col items-center text-center"><span className="mb-1 flex h-5 w-5 items-center justify-center rounded-full bg-emerald-600 text-white"><Check className="h-3 w-3" /></span><p className="text-[11px] font-semibold text-slate-700">Đặt hàng</p><p className="text-[10px] text-slate-500">{formatDateTimeVI(order.createdAt)}</p></li>
        <li className="relative z-10 flex flex-col items-center text-center"><span className="mb-1 flex h-5 w-5 items-center justify-center rounded-full bg-red-600 text-xs text-white">×</span><p className="text-[11px] font-semibold text-red-700">{endLabel}</p><p className="text-[10px] text-slate-500">Hiện tại</p></li>
      </ol> : <ol className="relative grid grid-cols-4 gap-1 pt-1">
        <span className="absolute left-[12.5%] right-[12.5%] top-[14px] h-0.5 bg-slate-200" aria-hidden="true" />
        {currentStep > 1 && <span className="absolute left-[12.5%] top-[14px] h-0.5 bg-emerald-500" style={{ width: progressWidth }} aria-hidden="true" />}
        {DELIVERY_STEPS.map((step) => {
          const complete = currentStep > step.step;
          const current = currentStep === step.step;
          return <li key={step.step} className="relative z-10 flex min-w-0 flex-col items-center text-center"><span className={`mb-1 flex h-5 w-5 items-center justify-center rounded-full border text-[9px] font-bold ${complete ? "border-emerald-600 bg-emerald-600 text-white" : current ? "border-slate-900 bg-white text-slate-900 ring-2 ring-slate-200" : "border-slate-300 bg-white text-slate-400"}`}>{complete ? <Check className="h-3 w-3" /> : step.step}</span><p className={`truncate text-[10px] font-semibold ${complete || current ? "text-slate-700" : "text-slate-400"}`}>{step.label}</p>{step.step === 1 && <p className="truncate text-[9px] text-slate-500">{formatDateTimeVI(order.createdAt)}</p>}</li>;
        })}
      </ol>}
      {order.status === "ON_HOLD" && <p className="mt-2 text-[11px] font-medium text-amber-700">Đơn hàng đang tạm giữ</p>}
    </div>
  );
}
