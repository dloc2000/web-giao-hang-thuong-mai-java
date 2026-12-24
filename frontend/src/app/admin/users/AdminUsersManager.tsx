"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { LockKeyhole, Plus, Search, Users } from "lucide-react";
import {
  Alert,
  Badge,
  type BadgeVariant,
  Breadcrumb,
  Button,
  Card,
  CardContent,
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
  useToast,
} from "@/components/ui";
import { extractApiErrorMessage } from "@/lib/auth";
import { createAdminUser, fetchAdminUserSummary, fetchAdminUsers, updateAdminUser, updateAdminUserStatus } from "@/lib/user-api";
import type { Role, UserResponse } from "@/types/api";

const ROLE_LABEL: Record<Role, string> = {
  CUSTOMER: "Khách hàng",
  SHIPPER: "Nhân viên giao hàng",
  ADMIN: "Quản trị viên",
};
function getStatusMeta(active: boolean): { label: string; variant: BadgeVariant } {
  return active
    ? { label: "Hoạt động", variant: "success" }
    : { label: "Đã khóa", variant: "danger" };
}

export function AdminUsersManager() {
  const toast = useToast();
  const [query, setQuery] = useState("");
  const [role, setRole] = useState<Role | "">("");
  const [status, setStatus] = useState<boolean | "">("");
  const [page, setPage] = useState(0);
  const [users, setUsers] = useState<UserResponse[]>([]);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);
  const [summary, setSummary] = useState({ totalUsers: 0, activeUsers: 0, lockedUsers: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editingUser, setEditingUser] = useState<UserResponse | null>(null);
  const [editName, setEditName] = useState("");
  const [editPhone, setEditPhone] = useState("");
  const [editRole, setEditRole] = useState<Role>("CUSTOMER");
  const [newPassword, setNewPassword] = useState("");
  const [saving, setSaving] = useState(false);
  const [changingStatus, setChangingStatus] = useState(false);
  const [creating, setCreating] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [createName, setCreateName] = useState("");
  const [createEmail, setCreateEmail] = useState("");
  const [createPassword, setCreatePassword] = useState("");
  const [createRole, setCreateRole] = useState<Role>("CUSTOMER");

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [listResponse, summaryResponse] = await Promise.all([
        fetchAdminUsers({ keyword: query, role, active: status, page, size: 10 }),
        fetchAdminUserSummary(),
      ]);
      const data = listResponse.data;
      setUsers(data?.items ?? []);
      setTotalPages(data?.totalPages ?? 0);
      setTotalElements(data?.totalElements ?? 0);
      if (summaryResponse.data) setSummary(summaryResponse.data);
    } catch (err) {
      setError(extractApiErrorMessage(err, "Không thể tải danh sách người dùng"));
    } finally {
      setLoading(false);
    }
  }, [page, query, role, status]);

  useEffect(() => {
    void loadUsers();
  }, [loadUsers]);

  function openUserDetails(user: UserResponse) {
    setEditingUser(user);
    setEditName(user.fullName);
    setEditPhone(user.phone ?? "");
    setEditRole(user.role);
    setNewPassword("");
  }

  async function saveUserDetails(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editingUser) return;
    setSaving(true);
    try {
      const response = await updateAdminUser(editingUser.id, {
        fullName: editName.trim(),
        phone: editPhone.trim() || undefined,
        role: editRole,
        ...(newPassword.trim() ? { password: newPassword } : {}),
      });
      toast.push({ variant: "success", title: "Đã cập nhật người dùng", description: response.data?.fullName });
      setEditingUser(null);
      setNewPassword("");
      await loadUsers();
    } catch (err) {
      toast.push({ variant: "error", title: "Không thể cập nhật người dùng", description: extractApiErrorMessage(err) });
    } finally {
      setSaving(false);
    }
  }

  async function toggleUserStatus() {
    if (!editingUser) return;
    setChangingStatus(true);
    try {
      const response = await updateAdminUserStatus(editingUser.id, !editingUser.active);
      if (response.data) setEditingUser(response.data);
      toast.push({
        variant: "success",
        title: editingUser.active ? "Đã khóa tài khoản" : "Đã mở khóa tài khoản",
        description: editingUser.email,
      });
      await loadUsers();
    } catch (err) {
      toast.push({ variant: "error", title: "Không thể đổi trạng thái tài khoản", description: extractApiErrorMessage(err) });
    } finally {
      setChangingStatus(false);
    }
  }

  async function submitCreateUser(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setCreating(true);
    try {
      const response = await createAdminUser({ fullName: createName.trim(), email: createEmail.trim(), password: createPassword, role: createRole });
      toast.push({ variant: "success", title: "Đã thêm người dùng", description: response.data?.email });
      setCreateOpen(false);
      setCreateName(""); setCreateEmail(""); setCreatePassword(""); setCreateRole("CUSTOMER");
      setPage(0);
      await loadUsers();
    } catch (err) {
      toast.push({ variant: "error", title: "Không thể thêm người dùng", description: extractApiErrorMessage(err) });
    } finally {
      setCreating(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <Breadcrumb items={[{ label: "Tổng quan", href: "/admin" }, { label: "Quản lý người dùng" }]} />
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
          <h1 className="text-2xl font-bold tracking-[-0.02em] text-ink">Quản lý người dùng</h1>
        <p className="mt-1 text-sm text-ink-secondary">Theo dõi tài khoản, vai trò và trạng thái người dùng trong hệ thống.</p>
          </div>
          <Button leftIcon={<Plus className="h-3.5 w-3.5" />} onClick={() => setCreateOpen(true)}>Thêm người dùng</Button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <SummaryCard label="Tổng người dùng" value={summary.totalUsers} detail="Tài khoản trong hệ thống" />
        <SummaryCard label="Đang hoạt động" value={summary.activeUsers} detail="Có thể sử dụng dịch vụ" />
        <SummaryCard label="Đã khóa" value={summary.lockedUsers} detail="Tài khoản đang bị khóa" />
      </div>

      <Card>
        <CardContent className="grid gap-3 sm:grid-cols-3">
          <Input
            aria-label="Tìm người dùng"
            placeholder="Tìm theo tên, email, số điện thoại..."
            value={query}
            onChange={(event) => { setQuery(event.target.value); setPage(0); }}
            leftIcon={<Search className="h-4 w-4" />}
          />
          <Select aria-label="Lọc theo vai trò" value={role} onChange={(event) => { setRole(event.target.value as Role | ""); setPage(0); }} options={[
            { label: "Tất cả vai trò", value: "" },
            { label: "Khách hàng", value: "CUSTOMER" },
            { label: "Nhân viên giao hàng", value: "SHIPPER" },
            { label: "Quản trị viên", value: "ADMIN" },
          ]} />
          <Select aria-label="Lọc theo trạng thái" value={status === "" ? "" : String(status)} onChange={(event) => { setStatus(event.target.value === "" ? "" : event.target.value === "true"); setPage(0); }} options={[
            { label: "Tất cả trạng thái", value: "" },
            { label: "Hoạt động", value: "true" },
            { label: "Đã khóa", value: "false" },
          ]} />
        </CardContent>
      </Card>

      {error && <Alert variant="danger" title="Lỗi tải dữ liệu">{error}</Alert>}
      <div className="flex items-center justify-between text-sm">
        <p className="font-semibold text-ink">Danh sách tài khoản</p>
        <p className="text-ink-muted">{loading ? "Đang tải..." : `Hiển thị ${users.length}/${totalElements} người dùng`}</p>
      </div>

      {loading ? (
        <Card><CardContent className="space-y-3"><Skeleton className="h-8 w-full" /><Skeleton className="h-12 w-full" /><Skeleton className="h-12 w-full" /></CardContent></Card>
      ) : users.length ? (
        <>
          <TableContainer>
            <Table>
              <TableHeader><TableRow>
                <TableHead>Mã người dùng</TableHead><TableHead>Thông tin tài khoản</TableHead><TableHead>Số điện thoại</TableHead>
                <TableHead>Vai trò</TableHead><TableHead>Trạng thái</TableHead><TableHead>Ngày tham gia</TableHead><TableHead className="text-right">Thao tác</TableHead>
              </TableRow></TableHeader>
              <TableBody>{users.map((user) => (
                <TableRow key={user.id}>
                  <TableCell className="whitespace-nowrap text-xs font-semibold text-brand-700">{user.id.slice(0, 8)}</TableCell>
                  <TableCell><div className="text-sm font-medium text-ink">{user.fullName}</div><div className="text-xs text-ink-muted">{user.email}</div></TableCell>
                  <TableCell className="whitespace-nowrap text-sm text-ink-secondary">{user.phone || "—"}</TableCell>
                  <TableCell className="whitespace-nowrap text-sm">{ROLE_LABEL[user.role]}</TableCell>
                  <TableCell><Badge variant={getStatusMeta(user.active).variant} dot>{getStatusMeta(user.active).label}</Badge></TableCell>
                  <TableCell className="whitespace-nowrap text-xs text-ink-muted">{new Date(user.createdAt).toLocaleDateString("vi-VN")}</TableCell>
                  <TableCell className="text-right"><Button variant="ghost" size="sm" onClick={() => openUserDetails(user)}>Chi tiết</Button></TableCell>
                </TableRow>
              ))}</TableBody>
            </Table>
          </TableContainer>
          <Pagination page={page} totalPages={totalPages} totalElements={totalElements} onPageChange={setPage} />
        </>
      ) : (
        <Card><CardContent className="flex flex-col items-center gap-2 py-12 text-center">
          <Users className="h-6 w-6 text-ink-muted" aria-hidden="true" />
          <p className="text-sm font-semibold text-ink">Không tìm thấy người dùng</p>
          <p className="text-xs text-ink-muted">Thử thay đổi từ khóa hoặc bộ lọc.</p>
        </CardContent></Card>
      )}

      <Modal open={Boolean(editingUser)} onClose={() => setEditingUser(null)} title="Chi tiết người dùng" size="lg"
        description={editingUser ? `${editingUser.id} · ${editingUser.email}` : undefined}
        footer={editingUser ? <>
          <Button variant="outline" onClick={() => setEditingUser(null)}>Đóng</Button>
          <Button type="submit" form="edit-user-form" loading={saving}>Lưu thay đổi</Button>
        </> : undefined}>
        {editingUser && <form id="edit-user-form" className="space-y-4" onSubmit={saveUserDetails}>
          <div className="flex items-center justify-between gap-3 rounded-sm border border-border bg-surface-muted/60 p-3">
            <div><p className="text-xs text-ink-muted">Trạng thái tài khoản</p><div className="mt-1"><Badge variant={getStatusMeta(editingUser.active).variant} dot>{getStatusMeta(editingUser.active).label}</Badge></div></div>
            <Button type="button" size="sm" loading={changingStatus} variant={editingUser.active ? "danger" : "secondary"} leftIcon={<LockKeyhole className="h-3.5 w-3.5" />} onClick={() => void toggleUserStatus()}>
              {editingUser.active ? "Khóa tài khoản" : "Mở khóa tài khoản"}
            </Button>
          </div>
          <Input label="Họ và tên" value={editName} onChange={(event) => setEditName(event.target.value)} required maxLength={100} />
          <Input label="Số điện thoại" type="tel" value={editPhone} onChange={(event) => setEditPhone(event.target.value)} maxLength={20} />
          <Select label="Vai trò" value={editRole} onChange={(event) => setEditRole(event.target.value as Role)} options={[
            { label: "Khách hàng", value: "CUSTOMER" }, { label: "Nhân viên giao hàng", value: "SHIPPER" }, { label: "Quản trị viên", value: "ADMIN" },
          ]} />
          <Input label="Mật khẩu mới" type="password" autoComplete="new-password" placeholder="Để trống nếu không đổi mật khẩu" value={newPassword} onChange={(event) => setNewPassword(event.target.value)} minLength={8} helperText="Mật khẩu mới phải có ít nhất 8 ký tự." />
        </form>}
      </Modal>
      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Thêm người dùng" description="Nhập thông tin tài khoản mới. Mật khẩu cần ít nhất 8 ký tự."
        footer={<>
          <Button variant="outline" onClick={() => setCreateOpen(false)}>Hủy</Button>
          <Button type="submit" form="create-user-form" loading={creating}>Tạo tài khoản</Button>
        </>}>
        <form id="create-user-form" className="space-y-4" onSubmit={submitCreateUser}>
          <Input label="Gmail" type="email" autoComplete="email" value={createEmail} onChange={(event) => setCreateEmail(event.target.value)} required maxLength={150} />
          <Input label="Họ và tên" autoComplete="name" value={createName} onChange={(event) => setCreateName(event.target.value)} required maxLength={100} />
          <Input label="Mật khẩu" type="password" autoComplete="new-password" value={createPassword} onChange={(event) => setCreatePassword(event.target.value)} required minLength={8} maxLength={100} />
          <Select label="Vai trò" value={createRole} onChange={(event) => setCreateRole(event.target.value as Role)} options={[
            { label: "Khách hàng", value: "CUSTOMER" }, { label: "Nhân viên giao hàng", value: "SHIPPER" }, { label: "Quản trị viên", value: "ADMIN" },
          ]} />
        </form>
      </Modal>
    </div>
  );
}

function SummaryCard({ label, value, detail }: { label: string; value: number; detail: string }) {
  return <Card accent><CardContent>
    <p className="text-xs font-medium uppercase tracking-[0.04em] text-ink-muted">{label}</p>
    <p className="mt-1 text-3xl font-bold tabular-nums text-ink">{value}</p>
    <p className="mt-1 text-xs text-ink-secondary">{detail}</p>
  </CardContent></Card>;
}
