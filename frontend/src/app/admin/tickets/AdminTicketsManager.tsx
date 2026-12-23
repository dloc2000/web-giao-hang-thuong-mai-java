"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Pencil, RefreshCw, TicketCheck } from "lucide-react";
import {
  Alert,
  Badge,
  type BadgeVariant,
  Breadcrumb,
  Button,
  Card,
  CardContent,
  EmptyState,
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
import { formatDateTimeVI } from "@/lib/format";
import { fetchAllTickets, updateTicket } from "@/lib/support-api";
import type { TicketPriority, TicketResponse, TicketStatus } from "@/types/api";

const STATUS_META: Record<TicketStatus, { variant: BadgeVariant; label: string }> = {
  OPEN: { variant: "warning", label: "Mới tạo" },
  IN_PROGRESS: { variant: "brand", label: "Đang xử lý" },
  RESOLVED: { variant: "success", label: "Đã giải quyết" },
  CLOSED: { variant: "neutral", label: "Đã đóng" },
};

const PRIORITY_META: Record<TicketPriority, { variant: BadgeVariant; label: string }> = {
  LOW: { variant: "neutral", label: "Thấp" },
  MEDIUM: { variant: "info", label: "Trung bình" },
  HIGH: { variant: "danger", label: "Cao" },
};

export function AdminTicketsManager() {
  const toast = useToast();
  const [tickets, setTickets] = useState<TicketResponse[]>([]);
  const [statusFilter, setStatusFilter] = useState<TicketStatus | "">("");
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [editing, setEditing] = useState<TicketResponse | null>(null);
  const [nextStatus, setNextStatus] = useState<TicketStatus>("IN_PROGRESS");
  const [adminNote, setAdminNote] = useState("");
  const [saving, setSaving] = useState(false);

  const loadTickets = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const token = getStoredAccessToken();
      const response = await fetchAllTickets(statusFilter || undefined, page, 20, token);
      const data = response.data;
      setTickets(data?.items ?? []);
      setTotalPages(data?.totalPages ?? 0);
      setTotalElements(data?.totalElements ?? 0);
    } catch (err) {
      setError(extractApiErrorMessage(err, "Không thể tải danh sách ticket"));
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter]);

  useEffect(() => {
    void loadTickets();
  }, [loadTickets]);

  async function handleUpdate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editing) return;
    setSaving(true);
    try {
      const token = getStoredAccessToken();
      await updateTicket(
        editing.id,
        { status: nextStatus, adminNote: adminNote.trim() || undefined },
        token
      );
      toast.push({ variant: "success", title: "Đã cập nhật ticket", description: editing.ticketCode });
      setEditing(null);
      await loadTickets();
    } catch (err) {
      toast.push({
        variant: "error",
        title: "Không thể cập nhật ticket",
        description: extractApiErrorMessage(err),
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <Breadcrumb
          items={[
            { label: "Tổng quan", href: "/admin" },
            { label: "Ticket / Khiếu nại" },
          ]}
        />
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-[-0.02em] text-ink">
              Quản lý ticket / khiếu nại
            </h1>
            <p className="mt-1 text-sm text-ink-secondary">
              Xử lý các yêu cầu hỗ trợ gắn với mã đơn hàng của khách.
            </p>
          </div>
          <Button
            variant="outline"
            size="sm"
            leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
            onClick={() => void loadTickets()}
          >
            Tải lại
          </Button>
        </div>
      </div>

      <Card>
        <CardContent className="flex items-center gap-4 py-4">
          <Select
            wrapperClassName="w-60"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as TicketStatus | "");
              setPage(0);
            }}
            options={[
              { label: "Tất cả trạng thái", value: "" },
              { label: "Mới tạo (OPEN)", value: "OPEN" },
              { label: "Đang xử lý (IN_PROGRESS)", value: "IN_PROGRESS" },
              { label: "Đã giải quyết (RESOLVED)", value: "RESOLVED" },
              { label: "Đã đóng (CLOSED)", value: "CLOSED" },
            ]}
          />
        </CardContent>
      </Card>

      {error && <Alert variant="danger">{error}</Alert>}

      {loading ? (
        <Card>
          <CardContent className="space-y-3">
            <Skeleton className="h-8 w-full" />
            <Skeleton className="h-12 w-full" />
          </CardContent>
        </Card>
      ) : tickets.length === 0 ? (
        <EmptyState
          icon={<TicketCheck className="h-5 w-5" aria-hidden="true" />}
          title="Chưa có ticket nào"
          description="Các yêu cầu khiếu nại từ trang /orders sẽ hiển thị tại đây."
        />
      ) : (
        <>
          <TableContainer>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Mã ticket</TableHead>
                  <TableHead>Đơn hàng</TableHead>
                  <TableHead>Khách hàng</TableHead>
                  <TableHead>Tiêu đề</TableHead>
                  <TableHead>Ưu tiên</TableHead>
                  <TableHead>Trạng thái</TableHead>
                  <TableHead>Ngày tạo</TableHead>
                  <TableHead className="text-right">Xử lý</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {tickets.map((ticket) => (
                  <TableRow key={ticket.id}>
                    <TableCell className="text-xs font-semibold text-brand-700 whitespace-nowrap">
                      {ticket.ticketCode}
                    </TableCell>
                    <TableCell className="text-xs font-medium whitespace-nowrap">
                      {ticket.orderCode}
                    </TableCell>
                    <TableCell>
                      <div className="text-sm font-medium text-ink">{ticket.customerName}</div>
                      <div className="text-xs text-ink-muted">{ticket.customerEmail}</div>
                    </TableCell>
                    <TableCell className="max-w-xs truncate text-sm text-ink">
                      {ticket.subject}
                    </TableCell>
                    <TableCell>
                      <Badge variant={PRIORITY_META[ticket.priority].variant}>
                        {PRIORITY_META[ticket.priority].label}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant={STATUS_META[ticket.status].variant} dot>
                        {STATUS_META[ticket.status].label}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-xs text-ink-muted whitespace-nowrap">
                      {formatDateTimeVI(ticket.createdAt)}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        leftIcon={<Pencil className="h-3.5 w-3.5" />}
                        onClick={() => {
                          setEditing(ticket);
                          setNextStatus(ticket.status);
                          setAdminNote(ticket.adminNote ?? "");
                        }}
                      >
                        Cập nhật
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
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

      <Modal
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title={editing ? `Xử lý ${editing.ticketCode}` : "Xử lý ticket"}
        description={editing ? `Đơn ${editing.orderCode} · ${editing.customerName}` : undefined}
        footer={
          <>
            <Button variant="outline" onClick={() => setEditing(null)}>
              Hủy
            </Button>
            <Button type="submit" form="update-ticket-form" loading={saving}>
              Lưu cập nhật
            </Button>
          </>
        }
      >
        {editing && (
          <form id="update-ticket-form" onSubmit={handleUpdate} className="space-y-4">
            <div className="rounded-sm border border-border bg-surface-muted/60 p-3 text-sm">
              <p className="font-semibold text-ink">{editing.subject}</p>
              <p className="mt-1 text-xs text-ink-secondary leading-5">{editing.description}</p>
            </div>
            <Select
              label="Trạng thái"
              value={nextStatus}
              onChange={(e) => setNextStatus(e.target.value as TicketStatus)}
              options={[
                { label: "Mới tạo (OPEN)", value: "OPEN" },
                { label: "Đang xử lý (IN_PROGRESS)", value: "IN_PROGRESS" },
                { label: "Đã giải quyết (RESOLVED)", value: "RESOLVED" },
                { label: "Đã đóng (CLOSED)", value: "CLOSED" },
              ]}
            />
            <Textarea
              label="Ghi chú phản hồi cho khách"
              rows={3}
              placeholder="Ví dụ: Đã liên hệ đơn vị vận chuyển gửi bù phụ kiện..."
              value={adminNote}
              onChange={(e) => setAdminNote(e.target.value)}
            />
          </form>
        )}
      </Modal>
    </div>
  );
}
