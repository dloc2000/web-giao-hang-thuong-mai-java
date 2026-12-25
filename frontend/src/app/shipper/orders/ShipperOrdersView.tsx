"use client";

import { useCallback, useEffect, useState } from "react";
import { Check, Clock, MapPin, PackageCheck, Truck } from "lucide-react";
import { AppHeader } from "@/components/layout/AppHeader";
import { Alert, Badge, type BadgeVariant, Breadcrumb, Button, EmptyState, Modal, Pagination, Skeleton, Table, TableBody, TableCell, TableContainer, TableHead, TableHeader, TableRow } from "@/components/ui";
import { extractApiErrorMessage, getStoredAccessToken } from "@/lib/auth";
import { formatCurrencyVND, formatDateTimeVI } from "@/lib/format";
import { fetchShipperOrders, updateShipperOrderStatus } from "@/lib/order-api";
import type { OrderResponse, OrderStatus } from "@/types/api";

const STATUS: Record<OrderStatus, { label: string; variant: BadgeVariant }> = {
  PENDING: { label: "Chờ xử lý", variant: "warning" }, PROCESSING: { label: "Đang đóng gói", variant: "brand" },
  SHIPPING: { label: "Đang giao", variant: "info" }, DELIVERED: { label: "Đã giao", variant: "success" },
  CANCELLED: { label: "Đã hủy", variant: "danger" }, ON_HOLD: { label: "Tạm giữ", variant: "warning" }, RETURNED: { label: "Hoàn hàng", variant: "danger" },
};

export function ShipperOrdersView() {
  const [orders, setOrders] = useState<OrderResponse[]>([]);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);
  const [loading, setLoading] = useState(true);
  const [isLoggedIn, setIsLoggedIn] = useState<boolean | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [selectedOrder, setSelectedOrder] = useState<OrderResponse | null>(null);
  const [authVersion, setAuthVersion] = useState(0);
  const [updatingOrderId, setUpdatingOrderId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const loadOrders = useCallback(async () => {
    const token = getStoredAccessToken();
    if (!token) { setIsLoggedIn(false); setLoading(false); return; }
    setIsLoggedIn(true); setLoading(true); setError(null);
    try {
      const response = await fetchShipperOrders(page, 20);
      setOrders(response.data?.items ?? []);
      setTotalPages(response.data?.totalPages ?? 0);
      setTotalElements(response.data?.totalElements ?? 0);
    } catch (err) { setError(extractApiErrorMessage(err, "Không thể tải lịch sử giao hàng")); }
    finally { setLoading(false); }
  }, [page]);

  async function markAsDelivered(order: OrderResponse) {
    setUpdatingOrderId(order.id);
    setActionError(null);
    try {
      const response = await updateShipperOrderStatus(order.id, "DELIVERED");
      const updatedOrder = response.data;
      if (!updatedOrder) throw new Error("Không nhận được dữ liệu đơn hàng sau khi cập nhật.");
      setOrders((current) => current.map((item) => item.id === order.id ? updatedOrder : item));
      setSelectedOrder((current) => current?.id === order.id ? updatedOrder : current);
    } catch (err) {
      setActionError(extractApiErrorMessage(err, "Không thể xác nhận đơn đã giao."));
    } finally {
      setUpdatingOrderId(null);
    }
  }

  useEffect(() => { void loadOrders(); }, [loadOrders, authVersion]);

  return <div className="min-h-screen bg-[#F8FAFC]">
    <AppHeader onAuthChange={() => setAuthVersion((version) => version + 1)} />
    <main className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
      <div className="space-y-2"><Breadcrumb items={[{ label: "Cửa hàng", href: "/" }, { label: "Lịch sử giao hàng" }]} /><div className="flex items-center gap-3"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-900 text-white"><Truck className="h-5 w-5" /></span><div><h1 className="text-2xl font-bold tracking-tight text-slate-900">Lịch sử giao hàng</h1><p className="mt-0.5 text-sm text-slate-500">Các đơn hàng đã và đang được phân công cho bạn.</p></div></div></div>
      {error && <Alert variant="danger" title="Không thể tải lịch sử">{error}</Alert>}
      {isLoggedIn === false ? <EmptyState icon={<PackageCheck className="h-5 w-5" />} title="Vui lòng đăng nhập" description="Đăng nhập bằng tài khoản shipper để xem các đơn được phân công." /> : loading ? <div className="space-y-3">{[1, 2, 3].map((item) => <Skeleton key={item} className="h-16 w-full rounded-xl" />)}</div> : orders.length === 0 ? <EmptyState icon={<PackageCheck className="h-5 w-5" />} title="Chưa có đơn được phân công" description="Đơn hàng sẽ xuất hiện tại đây sau khi quản trị viên gán cho bạn." /> : <>
        <div className="flex items-center justify-between"><p className="text-sm font-semibold text-slate-800">Danh sách đơn giao</p><p className="text-xs text-slate-500">Tổng {totalElements} đơn</p></div>
        <TableContainer><Table><TableHeader><TableRow><TableHead>Mã đơn</TableHead><TableHead>Người nhận</TableHead><TableHead>Ngày đặt</TableHead><TableHead>Trạng thái</TableHead><TableHead className="text-right">Thu hộ / Tổng tiền</TableHead><TableHead className="text-right">Thao tác</TableHead></TableRow></TableHeader><TableBody>{orders.map((order) => <TableRow key={order.id}><TableCell><span className="font-mono text-xs font-semibold text-brand-700">{order.orderCode}</span></TableCell><TableCell><p className="font-medium text-slate-900">{order.recipientName}</p><p className="text-xs text-slate-500">{order.recipientPhone}</p></TableCell><TableCell className="whitespace-nowrap text-xs">{formatDateTimeVI(order.createdAt)}</TableCell><TableCell><Badge variant={STATUS[order.status].variant} dot>{STATUS[order.status].label}</Badge></TableCell><TableCell className="text-right font-semibold">{formatCurrencyVND(order.totalAmount)}</TableCell><TableCell className="text-right"><Button size="sm" variant="outline" onClick={() => setSelectedOrder(order)}>Chi tiết</Button></TableCell></TableRow>)}</TableBody></Table></TableContainer>
        <Pagination page={page} totalPages={totalPages} totalElements={totalElements} onPageChange={setPage} />
      </>}
    </main>
    <Modal open={Boolean(selectedOrder)} onClose={() => setSelectedOrder(null)} title="Chi tiết đơn giao" size="lg" description={actionError ?? selectedOrder?.orderCode} footer={<><Button variant="outline" onClick={() => setSelectedOrder(null)}>Đóng</Button>{selectedOrder?.status === "SHIPPING" && <Button loading={updatingOrderId === selectedOrder.id} disabled={updatingOrderId !== null} rightIcon={<Check className="h-3.5 w-3.5" />} onClick={() => void markAsDelivered(selectedOrder)}>Xác nhận đã giao</Button>}</>}>
      {selectedOrder && <div className="space-y-4"><div className="grid gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-2"><div><p className="text-xs text-slate-500">Người nhận</p><p className="font-semibold">{selectedOrder.recipientName}</p><p className="text-xs text-slate-600">{selectedOrder.recipientPhone}</p></div><div><p className="text-xs text-slate-500">Trạng thái</p><Badge className="mt-1" variant={STATUS[selectedOrder.status].variant} dot>{STATUS[selectedOrder.status].label}</Badge></div><div className="sm:col-span-2"><p className="flex items-center gap-1.5 text-xs text-slate-500"><MapPin className="h-3.5 w-3.5" />Địa chỉ giao hàng</p><p className="mt-1 text-sm">{selectedOrder.shippingAddress}</p></div></div><h2 className="text-sm font-semibold">Sản phẩm trong đơn</h2><ul className="divide-y divide-slate-200 rounded-xl border border-slate-200">{selectedOrder.items.map((item) => <li key={item.id} className="flex items-start justify-between gap-3 p-3"><span><span className="block text-sm font-medium">{item.productName}</span><span className="text-xs text-slate-500">SKU {item.productSku} · SL {item.quantity}</span></span><span className="whitespace-nowrap text-sm font-semibold">{formatCurrencyVND(item.lineTotal)}</span></li>)}</ul><div className="flex items-center justify-between border-t border-slate-200 pt-3 text-sm"><span className="flex items-center gap-1.5 text-slate-500"><Clock className="h-3.5 w-3.5" />Đặt lúc {formatDateTimeVI(selectedOrder.createdAt)}</span><span className="font-bold">{formatCurrencyVND(selectedOrder.totalAmount)}</span></div></div>}
    </Modal>
  </div>;
}
