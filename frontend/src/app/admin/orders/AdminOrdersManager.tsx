"use client";

import { useCallback, useEffect, useState } from "react";
import { ClipboardList, Search } from "lucide-react";
import { Alert, Badge, type BadgeVariant, Breadcrumb, Button, Card, CardContent, Input, Modal, Pagination, Select, Skeleton, Table, TableBody, TableCell, TableContainer, TableHead, TableHeader, TableRow, useToast } from "@/components/ui";
import { extractApiErrorMessage } from "@/lib/auth";
import { assignOrderShipper, fetchAdminOrders, updateAdminOrderStatus } from "@/lib/order-api";
import { fetchAdminUsers } from "@/lib/user-api";
import type { OrderResponse, OrderStatus, UserResponse } from "@/types/api";

const STATUS: Record<OrderStatus, { label: string; variant: BadgeVariant }> = {
  PENDING: { label: "Chờ xác nhận", variant: "warning" }, PROCESSING: { label: "Đang xử lý", variant: "info" },
  SHIPPING: { label: "Đang giao", variant: "brand" }, DELIVERED: { label: "Đã giao", variant: "success" },
  CANCELLED: { label: "Đã hủy", variant: "danger" }, ON_HOLD: { label: "Tạm giữ", variant: "warning" }, RETURNED: { label: "Đã hoàn hàng", variant: "neutral" },
};
const STATUS_OPTIONS = Object.entries(STATUS).map(([value, meta]) => ({ value, label: meta.label }));
const money = (value: number) => `${value.toLocaleString("vi-VN")} ₫`;

export function AdminOrdersManager() {
  const toast = useToast();
  const [orders, setOrders] = useState<OrderResponse[]>([]);
  const [shippers, setShippers] = useState<UserResponse[]>([]);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [totalOrders, setTotalOrders] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [selectedOrder, setSelectedOrder] = useState<OrderResponse | null>(null);
  const [busyOrderId, setBusyOrderId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true); setError(null);
    try {
      const [ordersResponse, shippersResponse] = await Promise.all([
        fetchAdminOrders(page, 20),
        fetchAdminUsers({ role: "SHIPPER", active: true, page: 0, size: 100 }),
      ]);
      const result = ordersResponse.data;
      setOrders(result?.items ?? []); setTotalPages(result?.totalPages ?? 0); setTotalOrders(result?.totalElements ?? 0);
      setShippers(activeShippersOnly(shippersResponse.data?.items ?? []));
    } catch (err) { setError(extractApiErrorMessage(err, "Không thể tải danh sách đơn hàng")); }
    finally { setLoading(false); }
  }, [page]);

  useEffect(() => { void load(); }, [load]);

  const visibleOrders = orders.filter((order) => !query.trim() || [order.orderCode, order.userName, order.userEmail, order.recipientName].some((value) => value?.toLowerCase().includes(query.trim().toLowerCase())));

  async function changeStatus(order: OrderResponse, status: OrderStatus) {
    setBusyOrderId(order.id);
    try { await updateAdminOrderStatus(order.id, status); toast.push({ variant: "success", title: "Đã cập nhật trạng thái đơn", description: order.orderCode }); await load(); }
    catch (err) { toast.push({ variant: "error", title: "Không thể đổi trạng thái đơn", description: extractApiErrorMessage(err) }); }
    finally { setBusyOrderId(null); }
  }

  async function assignShipper(order: OrderResponse, shipperId: string) {
    if (!shipperId) return;
    setBusyOrderId(order.id);
    try { await assignOrderShipper(order.id, shipperId); toast.push({ variant: "success", title: "Đã gán shipper", description: order.orderCode }); await load(); }
    catch (err) { toast.push({ variant: "error", title: "Không thể gán shipper", description: extractApiErrorMessage(err) }); }
    finally { setBusyOrderId(null); }
  }

  return <div className="space-y-6">
    <div className="space-y-2"><Breadcrumb items={[{ label: "Tổng quan", href: "/admin" }, { label: "Quản lý đơn hàng" }]} /><h1 className="text-2xl font-bold tracking-[-0.02em] text-ink">Quản lý đơn hàng</h1><p className="text-sm text-ink-secondary">Theo dõi trạng thái hiện tại và gán shipper cho từng đơn hàng.</p></div>
    <Card accent><CardContent><p className="text-xs font-medium uppercase tracking-[0.04em] text-ink-muted">Tổng số đơn hàng</p><p className="mt-1 text-3xl font-bold tabular-nums text-ink">{totalOrders}</p><p className="mt-1 text-xs text-ink-secondary">Tất cả đơn hàng trong hệ thống</p></CardContent></Card>
    <Card><CardContent><Input aria-label="Tìm đơn hàng" placeholder="Tìm theo mã đơn, tên hoặc email khách hàng..." value={query} onChange={(event) => setQuery(event.target.value)} leftIcon={<Search className="h-4 w-4" />} /></CardContent></Card>
    {error && <Alert variant="danger" title="Lỗi tải dữ liệu">{error}</Alert>}
    {loading ? <Card><CardContent className="space-y-3"><Skeleton className="h-8 w-full" /><Skeleton className="h-12 w-full" /><Skeleton className="h-12 w-full" /></CardContent></Card> : visibleOrders.length ? <>
      <TableContainer><Table><TableHeader><TableRow><TableHead>Mã đơn / Khách hàng</TableHead><TableHead>Ngày đặt</TableHead><TableHead>Tổng tiền</TableHead><TableHead>Trạng thái hiện tại</TableHead><TableHead>Đổi trạng thái</TableHead><TableHead>Shipper</TableHead><TableHead className="text-right">Chi tiết</TableHead></TableRow></TableHeader>
        <TableBody>{visibleOrders.map((order) => <TableRow key={order.id}><TableCell><p className="font-semibold text-ink">{order.orderCode}</p><p className="text-xs text-ink-secondary">{order.userName || order.recipientName}</p><p className="text-xs text-ink-muted">{order.userEmail}</p></TableCell><TableCell className="whitespace-nowrap text-xs">{new Date(order.createdAt).toLocaleString("vi-VN")}</TableCell><TableCell className="whitespace-nowrap">{money(order.totalAmount)}</TableCell><TableCell><Badge variant={STATUS[order.status].variant} dot>{STATUS[order.status].label}</Badge></TableCell><TableCell><Select aria-label={`Đổi trạng thái ${order.orderCode}`} value={order.status} disabled={busyOrderId === order.id} onChange={(event) => void changeStatus(order, event.target.value as OrderStatus)} options={STATUS_OPTIONS} /></TableCell><TableCell><div className="min-w-36"><Select aria-label={`Gán shipper ${order.orderCode}`} value={order.assignedShipperId ?? ""} disabled={busyOrderId === order.id || ["DELIVERED", "CANCELLED", "RETURNED"].includes(order.status)} onChange={(event) => void assignShipper(order, event.target.value)} options={[{ value: "", label: order.assignedShipperName || "Chọn shipper" }, ...(order.assignedShipperId && !shippers.some((shipper) => shipper.id === order.assignedShipperId) ? [{ value: order.assignedShipperId, label: order.assignedShipperName || "Shipper hiện tại" }] : []), ...shippers.map((shipper) => ({ value: shipper.id, label: shipper.fullName }))]} />{order.assignedShipperId && <p className="mt-1 text-[11px] text-ink-muted">SĐT: {order.assignedShipperPhone || "Chưa cập nhật"}</p>}</div></TableCell><TableCell className="text-right"><Button size="sm" variant="ghost" onClick={() => setSelectedOrder(order)}>Xem</Button></TableCell></TableRow>)}</TableBody>
      </Table></TableContainer><Pagination page={page} totalPages={totalPages} totalElements={totalOrders} onPageChange={setPage} />
    </> : <Card><CardContent className="flex flex-col items-center gap-2 py-12 text-center"><ClipboardList className="h-6 w-6 text-ink-muted" /><p className="text-sm font-semibold">Không tìm thấy đơn hàng</p><p className="text-xs text-ink-muted">Thử đổi từ khóa tìm kiếm.</p></CardContent></Card>}
    <Modal open={Boolean(selectedOrder)} onClose={() => setSelectedOrder(null)} title="Chi tiết đơn hàng" size="lg" description={selectedOrder?.orderCode} footer={<Button variant="outline" onClick={() => setSelectedOrder(null)}>Đóng</Button>}>
      {selectedOrder && <div className="space-y-4"><div className="grid gap-3 rounded-sm border border-border bg-surface-muted/40 p-4 sm:grid-cols-2"><p className="text-sm">Khách hàng: <strong>{selectedOrder.userName || selectedOrder.recipientName}</strong></p><p className="text-sm">Trạng thái: <Badge variant={STATUS[selectedOrder.status].variant}>{STATUS[selectedOrder.status].label}</Badge></p><p className="text-sm">Người nhận: {selectedOrder.recipientName}</p><p className="text-sm">Điện thoại: {selectedOrder.recipientPhone}</p><p className="text-sm sm:col-span-2">Địa chỉ: {selectedOrder.shippingAddress}</p></div><h3 className="text-sm font-semibold">Sản phẩm đã đặt</h3><ul className="divide-y divide-border rounded-sm border border-border">{selectedOrder.items.map((item) => <li key={item.id} className="flex justify-between gap-4 p-3 text-sm"><span>{item.productName} × {item.quantity}</span><span className="whitespace-nowrap">{money(item.lineTotal)}</span></li>)}</ul><p className="text-right text-sm font-semibold">Tổng thanh toán: {money(selectedOrder.totalAmount)}</p></div>}
    </Modal>
  </div>;
}

function activeShippersOnly(users: UserResponse[]) { return users.filter((user) => user.role === "SHIPPER" && user.active); }
