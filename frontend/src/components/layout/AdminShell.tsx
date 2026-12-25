"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowLeft,
  Layers,
  LayoutDashboard,
  Lock,
  MessageSquare,
  Package,
  ClipboardList,
  Tags,
  TicketCheck,
  Truck,
  Users,
} from "lucide-react";
import { AppHeader } from "@/components/layout/AppHeader";
import { Button, Card, CardContent } from "@/components/ui";
import { AUTH_SESSION_CHANGED_EVENT, getCurrentUser } from "@/lib/auth";
import { cn } from "@/lib/cn";
import type { UserResponse } from "@/types/api";

const SIDEBAR_ITEMS = [
  { href: "/admin", label: "Tổng quan", icon: LayoutDashboard, exact: true },
  { href: "/admin/products", label: "Quản lý sản phẩm", icon: Package, exact: false },
  { href: "/admin/categories", label: "Quản lý danh mục", icon: Tags, exact: false },
  { href: "/admin/users", label: "Quản lý người dùng", icon: Users, exact: false },
  { href: "/admin/orders", label: "Quản lý đơn hàng", icon: ClipboardList, exact: false },
  { href: "/admin/support", label: "Hỗ trợ chat", icon: MessageSquare, exact: false },
  { href: "/admin/tickets", label: "Ticket / Khiếu nại", icon: TicketCheck, exact: false },
  { href: "/ui-kit", label: "UI Kit", icon: Layers, exact: false },
];

export function AdminShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [user, setUser] = useState<UserResponse | null | undefined>(undefined);
  const [authVersion, setAuthVersion] = useState(0);

  useEffect(() => {
    let active = true;
    const sync = () => { void getCurrentUser().then((current) => { if (active) setUser(current); }); };
    sync();
    window.addEventListener(AUTH_SESSION_CHANGED_EVENT, sync);
    return () => { active = false; window.removeEventListener(AUTH_SESSION_CHANGED_EVENT, sync); };
  }, [authVersion]);

  const isAdmin = user?.role === "ADMIN";

  if (user === undefined) {
    return (
      <div className="min-h-screen bg-canvas">
        <AppHeader onAuthChange={() => setAuthVersion((v) => v + 1)} />
        <div className="mx-auto max-w-6xl px-4 py-12 text-sm text-ink-muted">
          Đang kiểm tra quyền truy cập...
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-canvas">
        <AppHeader onAuthChange={() => setAuthVersion((v) => v + 1)} />
        <main className="mx-auto flex max-w-lg items-center justify-center px-4 py-20">
          <Card accent className="w-full">
            <CardContent className="flex flex-col items-center gap-4 py-10 text-center">
              <span className="inline-flex h-12 w-12 items-center justify-center rounded-sm border border-danger-border bg-danger-bg text-danger">
                <Lock className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <h1 className="text-lg font-bold text-ink">Khu vực chỉ dành cho Quản trị viên</h1>
                <p className="mt-1 text-sm text-ink-secondary leading-6">
                  {user
                    ? `Tài khoản ${user.email} (${user.role}) không có quyền truy cập trang Quản lý.`
                    : "Vui lòng đăng nhập bằng tài khoản ADMIN ở góc phải trên để vào Dashboard."}
                </p>
              </div>
              <Link href="/">
                <Button variant="outline" leftIcon={<ArrowLeft className="h-4 w-4" />}>
                  Về trang chủ
                </Button>
              </Link>
            </CardContent>
          </Card>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-canvas flex">
      <aside className="hidden md:flex w-60 shrink-0 flex-col border-r border-border bg-surface sticky top-0 h-screen">
        <div className="flex h-14 items-center gap-2 border-b border-border px-5">
          <Link href="/" className="flex items-center gap-2">
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-xs bg-brand-700 text-white">
              <Truck className="h-4 w-4" aria-hidden="true" />
            </span>
            <span className="text-sm font-bold tracking-[-0.02em] text-ink">
              GIAOHANG<span className="text-brand-600">.ADMIN</span>
            </span>
          </Link>
        </div>

        <nav aria-label="Menu quản lý" className="flex-1 space-y-1 p-3">
          {SIDEBAR_ITEMS.map(({ href, label, icon: Icon, exact }) => {
            const active = exact
              ? pathname === href
              : pathname === href || pathname.startsWith(`${href}/`);
            return (
              <Link
                key={href}
                href={href}
                className={cn(
                  "flex items-center gap-2.5 rounded-sm px-3 py-2 text-sm font-medium transition-colors",
                  active
                    ? "bg-brand-600 text-white border border-brand-700"
                    : "text-ink-secondary border border-transparent hover:bg-brand-50 hover:text-brand-800"
                )}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                {label}
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-border p-3">
          <Link
            href="/"
            className="flex items-center gap-2 rounded-sm px-3 py-2 text-xs font-medium text-ink-secondary hover:bg-surface-muted hover:text-ink transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Về trang cửa hàng
          </Link>
        </div>
      </aside>

      <div className="flex-1 min-w-0 flex flex-col">
        <AppHeader onAuthChange={() => setAuthVersion((v) => v + 1)} />

        {/* Mobile sub-nav */}
        <div className="flex md:hidden items-center gap-1 overflow-x-auto border-b border-border bg-surface px-3 py-2">
          {SIDEBAR_ITEMS.filter((item) => item.href.startsWith("/admin")).map(
            ({ href, label, exact }) => {
              const active = exact
                ? pathname === href
                : pathname === href || pathname.startsWith(`${href}/`);
              return (
                <Link
                  key={href}
                  href={href}
                  className={cn(
                    "whitespace-nowrap rounded-sm px-3 py-1.5 text-xs font-medium",
                    active ? "bg-brand-600 text-white" : "bg-surface-muted text-ink-secondary"
                  )}
                >
                  {label}
                </Link>
              );
            }
          )}
        </div>

        <main className="mx-auto w-full max-w-6xl flex-1 space-y-6 px-4 py-8 sm:px-6">
          {children}
        </main>
      </div>
    </div>
  );
}
