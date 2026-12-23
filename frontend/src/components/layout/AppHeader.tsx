"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  ChevronDown,
  LayoutDashboard,
  LogIn,
  LogOut,
  PackageCheck,
  ShoppingCart,
  Store,
  TicketCheck,
  Truck,
  User,
} from "lucide-react";
import { NotificationBell } from "@/components/notification/NotificationBell";
import { Alert, Badge, Button, Input, Modal, useToast } from "@/components/ui";
import {
  clearAuthSession,
  extractApiErrorMessage,
  getStoredAccessToken,
  getStoredUser,
  loginApi,
  saveAuthSession,
} from "@/lib/auth";
import { CART_UPDATED_EVENT, fetchCart } from "@/lib/cart-api";
import type { UserResponse } from "@/types/api";

interface AppHeaderProps {
  onAuthChange?: () => void;
}

export function AppHeader({ onAuthChange }: AppHeaderProps) {
  const toast = useToast();
  const [user, setUser] = useState<UserResponse | null>(null);
  const [cartCount, setCartCount] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);
  const [loginOpen, setLoginOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const loadCartCount = useCallback(async () => {
    const token = getStoredAccessToken();
    if (!token) {
      setCartCount(0);
      return;
    }
    try {
      const response = await fetchCart(token);
      setCartCount(response.data?.totalItems ?? 0);
    } catch {
      setCartCount(0);
    }
  }, []);

  useEffect(() => {
    setUser(getStoredUser());
    void loadCartCount();
  }, [loadCartCount]);

  useEffect(() => {
    const handleCartUpdated = () => {
      void loadCartCount();
    };
    window.addEventListener(CART_UPDATED_EVENT, handleCartUpdated);
    return () => window.removeEventListener(CART_UPDATED_EVENT, handleCartUpdated);
  }, [loadCartCount]);

  useEffect(() => {
    if (!menuOpen) return;
    function handleOutsideClick(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setMenuOpen(false);
    }
    document.addEventListener("mousedown", handleOutsideClick);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [menuOpen]);

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const response = await loginApi(email.trim(), password);
      if (response.data) {
        saveAuthSession(response.data);
        setUser(response.data.user);
        setLoginOpen(false);
        setPassword("");
        void loadCartCount();
        toast.push({
          variant: "success",
          title: "Đăng nhập thành công",
          description: `${response.data.user.fullName} (${response.data.user.role})`,
        });
        onAuthChange?.();
      }
    } catch (err) {
      setError(extractApiErrorMessage(err, "Email hoặc mật khẩu không đúng"));
    } finally {
      setSubmitting(false);
    }
  }

  function handleLogout() {
    clearAuthSession();
    setUser(null);
    setCartCount(0);
    setMenuOpen(false);
    toast.push({ variant: "info", title: "Đã đăng xuất" });
    onAuthChange?.();
  }

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-border bg-surface">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-6 min-w-0">
            <Link href="/" className="flex items-center gap-2 shrink-0">
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-xs bg-brand-700 text-white">
                <Truck className="h-4 w-4" aria-hidden="true" />
              </span>
              <span className="text-sm font-bold tracking-[-0.02em] text-ink">
                GIAOHANG<span className="text-brand-600">.VN</span>
              </span>
            </Link>

            <Link
              href="/"
              className="hidden sm:inline-flex items-center gap-1.5 text-sm font-medium text-ink-secondary hover:text-brand-700 transition-colors"
            >
              <Store className="h-3.5 w-3.5" aria-hidden="true" />
              Cửa hàng
            </Link>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {user && <NotificationBell />}

            <Link
              href="/cart"
              aria-label="Giỏ hàng"
              className="relative inline-flex h-9 w-9 items-center justify-center rounded-sm border border-border bg-surface text-ink-secondary hover:border-brand-600 hover:text-brand-700 transition-colors"
            >
              <ShoppingCart className="h-4 w-4" aria-hidden="true" />
              {cartCount > 0 && (
                <span className="absolute -right-1.5 -top-1.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-brand-600 px-1 text-[10px] font-bold text-white tabular-nums">
                  {cartCount > 99 ? "99+" : cartCount}
                </span>
              )}
            </Link>

            {user ? (
              <div className="relative" ref={menuRef}>
                <button
                  type="button"
                  onClick={() => setMenuOpen((prev) => !prev)}
                  aria-expanded={menuOpen}
                  aria-haspopup="menu"
                  className="inline-flex items-center gap-2 rounded-sm border border-border bg-surface px-2.5 py-1.5 text-sm text-ink hover:border-brand-600 transition-colors cursor-pointer"
                >
                  <span className="inline-flex h-6 w-6 items-center justify-center rounded-xs bg-brand-50 text-brand-700 border border-brand-200">
                    <User className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                  <span className="hidden sm:inline font-medium max-w-[140px] truncate">
                    {user.fullName}
                  </span>
                  <ChevronDown className="h-3.5 w-3.5 text-ink-muted" aria-hidden="true" />
                </button>

                {menuOpen && (
                  <div
                    role="menu"
                    className="absolute right-0 mt-1.5 w-56 rounded-sm border border-border-strong bg-surface py-1 shadow-[var(--shadow-overlay)] animate-[slide-up_160ms_cubic-bezier(0.16,1,0.3,1)]"
                  >
                    <div className="border-b border-border px-3 py-2.5">
                      <p className="text-sm font-semibold text-ink truncate">{user.fullName}</p>
                      <p className="text-xs text-ink-muted truncate">{user.email}</p>
                      <div className="mt-1.5">
                        <Badge variant={user.role === "ADMIN" ? "brand" : "neutral"}>
                          {user.role}
                        </Badge>
                      </div>
                    </div>

                    <Link
                      href="/orders"
                      role="menuitem"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2 px-3 py-2 text-sm text-ink hover:bg-brand-50 hover:text-brand-800 transition-colors"
                    >
                      <PackageCheck className="h-4 w-4 text-brand-700" aria-hidden="true" />
                      Đơn hàng của tôi
                    </Link>

                    <Link
                      href="/tickets"
                      role="menuitem"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2 px-3 py-2 text-sm text-ink hover:bg-brand-50 hover:text-brand-800 transition-colors"
                    >
                      <TicketCheck className="h-4 w-4 text-brand-700" aria-hidden="true" />
                      Ticket hỗ trợ
                    </Link>

                    {user.role === "ADMIN" && (
                      <Link
                        href="/admin"
                        role="menuitem"
                        onClick={() => setMenuOpen(false)}
                        className="flex items-center gap-2 px-3 py-2 text-sm text-ink hover:bg-brand-50 hover:text-brand-800 transition-colors"
                      >
                        <LayoutDashboard className="h-4 w-4 text-brand-700" aria-hidden="true" />
                        Quản lý
                      </Link>
                    )}

                    <button
                      type="button"
                      role="menuitem"
                      onClick={handleLogout}
                      className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-danger hover:bg-danger-bg transition-colors cursor-pointer"
                    >
                      <LogOut className="h-4 w-4" aria-hidden="true" />
                      Đăng xuất
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <Button
                variant="primary"
                size="sm"
                onClick={() => setLoginOpen(true)}
                leftIcon={<LogIn className="h-3.5 w-3.5" />}
              >
                Đăng nhập
              </Button>
            )}
          </div>
        </div>
      </header>

      <Modal
        open={loginOpen}
        onClose={() => {
          setLoginOpen(false);
          setError(null);
        }}
        title="Đăng nhập"
        description="Đăng nhập để mua sắm hoặc truy cập trang quản lý (nếu là ADMIN)."
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => setLoginOpen(false)}>
              Hủy
            </Button>
            <Button type="submit" form="global-login-form" loading={submitting}>
              Đăng nhập
            </Button>
          </>
        }
      >
        <form id="global-login-form" onSubmit={handleLogin} className="space-y-4">
          {error && <Alert variant="danger">{error}</Alert>}
          <Input
            label="Email"
            type="email"
            required
            placeholder="admin@giaohang.vn"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
          />
          <Input
            label="Mật khẩu"
            type="password"
            required
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
          />
        </form>
      </Modal>
    </>
  );
}
