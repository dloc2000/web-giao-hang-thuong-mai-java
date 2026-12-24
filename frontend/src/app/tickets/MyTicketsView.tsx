"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Store, TicketCheck, User } from "lucide-react";
import { AppHeader } from "@/components/layout/AppHeader";
import {
  Alert,
  Badge,
  type BadgeVariant,
  Breadcrumb,
  Button,
  Card,
  CardContent,
  EmptyState,
  Pagination,
  Skeleton,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui";
import { extractApiErrorMessage, getStoredAccessToken } from "@/lib/auth";
import { formatDateTimeVI } from "@/lib/format";
import { fetchMyTickets } from "@/lib/support-api";
import type { TicketResponse, TicketStatus } from "@/types/api";

const STATUS_META: Record<TicketStatus, { variant: BadgeVariant; label: string }> = {
  OPEN: { variant: "warning", label: "Mới tạo" },
  IN_PROGRESS: { variant: "brand", label: "Đang xử lý" },
  RESOLVED: { variant: "success", label: "Đã giải quyết" },
  CLOSED: { variant: "neutral", label: "Đã đóng" },
};

export function MyTicketsView() {
  const [tickets, setTickets] = useState<TicketResponse[]>([]);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);
  const [isLoggedIn, setIsLoggedIn] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [authVersion, setAuthVersion] = useState(0);

  const loadTickets = useCallback(async () => {
    const token = getStoredAccessToken();
    if (!token) {
      setIsLoggedIn(false);
      setTickets([]);
      setLoading(false);
      return;
    }

    setIsLoggedIn(true);
    setLoading(true);
    setError(null);
    try {
      const response = await fetchMyTickets(page, 10, token);
      const data = response.data;
      setTickets(data?.items ?? []);
      setTotalPages(data?.totalPages ?? 0);
      setTotalElements(data?.totalElements ?? 0);
    } catch (err) {
      setError(extractApiErrorMessage(err, "Không thể tải danh sách ticket"));
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    void loadTickets();
  }, [loadTickets, authVersion]);

  return (
    <div className="min-h-screen bg-canvas">
      <AppHeader onAuthChange={() => setAuthVersion((v) => v + 1)} />

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
        <div className="space-y-2">
          <Breadcrumb
            items={[
              { label: "Cửa hàng", href: "/" },
              { label: "Hồ sơ", href: "/profile" },
              { label: "Ticket hỗ trợ" },
            ]}
          />
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold tracking-[-0.02em] text-ink">Ticket hỗ trợ của tôi</h1>
              <p className="mt-1 text-sm text-ink-secondary">
                Theo dõi tiến độ xử lý các yêu cầu khiếu nại gắn với đơn hàng.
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

        {error && <Alert variant="danger">{error}</Alert>}

        {isLoggedIn === false ? (
          <EmptyState
            icon={<TicketCheck className="h-5 w-5" aria-hidden="true" />}
            title="Vui lòng đăng nhập"
            description="Đăng nhập để theo dõi các ticket bạn đã gửi."
          />
        ) : loading ? (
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
            description="Bạn có thể gửi khiếu nại trực tiếp từ từng đơn hàng trong mục Đơn hàng của tôi."
            action={
              <Link href="/orders">
                <Button size="sm" variant="outline">
                  Xem đơn hàng của tôi
                </Button>
              </Link>
            }
          />
        ) : (
          <>
            <TableContainer>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Mã ticket</TableHead>
                    <TableHead>Đơn hàng</TableHead>
                    <TableHead>Tiêu đề</TableHead>
                    <TableHead>Trạng thái</TableHead>
                    <TableHead>Phản hồi CSKH</TableHead>
                    <TableHead>Ngày gửi</TableHead>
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
                      <TableCell className="font-medium text-ink">{ticket.subject}</TableCell>
                      <TableCell>
                        <Badge variant={STATUS_META[ticket.status].variant} dot>
                          {STATUS_META[ticket.status].label}
                        </Badge>
                      </TableCell>
                      <TableCell className="max-w-xs truncate text-xs text-ink-secondary">
                        {ticket.adminNote || "Đang chờ CSKH phản hồi"}
                      </TableCell>
                      <TableCell className="text-xs text-ink-muted whitespace-nowrap">
                        {formatDateTimeVI(ticket.createdAt)}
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
      </main>
    </div>
  );
}
