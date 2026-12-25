"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ChevronDown,
  LayoutDashboard,
  LogOut,
  MessageSquare,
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
  AUTH_SESSION_CHANGED_EVENT,
  clearAuthSession,
  extractApiErrorMessage,
  getStoredAccessToken,
  getStoredUser,
} from "@/lib/auth";
import { CART_UPDATED_EVENT, fetchCart } from "@/lib/cart-api";
import {
  fetchUnreadNotificationCount,
  markNotificationsReadByCategory,
  NOTIFICATIONS_UPDATED_EVENT,
  notifyNotificationsUpdated,
} from "@/lib/notification-api";
import type { UserResponse } from "@/types/api";

interface AppHeaderProps {
  onAuthChange?: () => void;
}

export function AppHeader({ onAuthChange }: AppHeaderProps) {
  const router = useRouter();
  const pathname = usePathname();
  const toast = useToast();
  const [user, setUser] = useState<UserResponse | null>(null);
  const [cartCount, setCartCount] = useState(0);
  const [ticketUnread, setTicketUnread] = useState(0);
  const [chatUnread, setChatUnread] = useState(0);
  const [cartBumping, setCartBumping] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const bumpTimerRef = useRef<number | null>(null);

  const loadSupportUnread = useCallback(async () => {
    const token = getStoredAccessToken();
    if (!token) {
      setTicketUnread(0);
      setChatUnread(0);
      return;
    }
    try {
      const res = await fetchUnreadNotificationCount(token);
      setTicketUnread(res.data?.ticketUnreadCount ?? 0);
      setChatUnread(res.data?.chatUnreadCount ?? 0);
    } catch {
      // silent
    }
  }, []);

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
    const syncAuthSession = () => {
      setUser(getStoredUser());
      void loadCartCount();
      void loadSupportUnread();
    };
    syncAuthSession();
    window.addEventListener(AUTH_SESSION_CHANGED_EVENT, syncAuthSession);
    window.addEventListener(NOTIFICATIONS_UPDATED_EVENT, loadSupportUnread);
    const timer = window.setInterval(() => {
      void loadSupportUnread();
    }, 15000);
    return () => {
      window.removeEventListener(AUTH_SESSION_CHANGED_EVENT, syncAuthSession);
      window.removeEventListener(NOTIFICATIONS_UPDATED_EVENT, loadSupportUnread);
      window.clearInterval(timer);
    };
  }, [loadCartCount, loadSupportUnread]);

  useEffect(() => {
    if (!user) return;
    const token = getStoredAccessToken();
    if (!token) return;
    if (pathname === "/tickets" || pathname.startsWith("/tickets/")) {
      void markNotificationsReadByCategory("TICKET", token)
        .then(() => {
          setTicketUnread(0);
          notifyNotificationsUpdated();
        })
        .catch(() => {});
    }
  }, [pathname, user]);

  useEffect(() => {
    const handleCartUpdated = () => {
      void loadCartCount();
      setCartBumping(false);
      window.requestAnimationFrame(() => {
        setCartBumping(true);
        if (bumpTimerRef.current) {
          window.clearTimeout(bumpTimerRef.current);
        }
        bumpTimerRef.current = window.setTimeout(() => setCartBumping(false), 450);
      });
    };
    window.addEventListener(CART_UPDATED_EVENT, handleCartUpdated);
    return () => {
      window.removeEventListener(CART_UPDATED_EVENT, handleCartUpdated);
      if (bumpTimerRef.current) {
        window.clearTimeout(bumpTimerRef.current);
      }
    };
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

  function handleLogout() {
    void clearAuthSession();
    setUser(null);
    setCartCount(0);
    setMenuOpen(false);
    toast.push({ variant: "info", title: "Đã đăng xuất" });
    onAuthChange?.();
    router.replace("/login");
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

            {user && user.role === "ADMIN" && (
              <>
                <Link
                  href="/admin/support"
                  className="hidden sm:inline-flex items-center gap-1.5 text-sm font-medium text-ink-secondary hover:text-brand-700 transition-colors"
                >
                  <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Chat</span>
                  {chatUnread > 0 && (
                    <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-danger px-1 text-[10px] font-bold text-white tabular-nums">
                      {chatUnread > 99 ? "99+" : chatUnread}
                    </span>
                  )}
                </Link>
                <Link
                  href="/admin/tickets"
                  className="hidden sm:inline-flex items-center gap-1.5 text-sm font-medium text-ink-secondary hover:text-brand-700 transition-colors"
                >
                  <TicketCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Ticket</span>
                  {ticketUnread > 0 && (
                    <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-danger px-1 text-[10px] font-bold text-white tabular-nums">
                      {ticketUnread > 99 ? "99+" : ticketUnread}
                    </span>
                  )}
                </Link>
              </>
            )}

            {user && user.role !== "ADMIN" && (
              <Link
                href="/tickets"
                className="hidden sm:inline-flex items-center gap-1.5 text-sm font-medium text-ink-secondary hover:text-brand-700 transition-colors"
              >
                <TicketCheck className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Ticket</span>
                {ticketUnread > 0 && (
                  <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-danger px-1 text-[10px] font-bold text-white tabular-nums">
                    {ticketUnread > 99 ? "99+" : ticketUnread}
                  </span>
                )}
              </Link>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {user && <NotificationBell />}

            <Link
              href="/cart"
              data-cart-target="true"
              aria-label="Giỏ hàng"
              className={`relative inline-flex h-9 w-9 items-center justify-center rounded-sm border bg-surface transition-colors ${
                cartBumping
                  ? "border-brand-600 text-brand-700 animate-cart-bump"
                  : "border-border text-ink-secondary hover:border-brand-600 hover:text-brand-700"
              }`}
            >
              <ShoppingCart className="h-4 w-4" aria-hidden="true" />
              {cartCount > 0 && (
                <span
                  className={`absolute -right-1.5 -top-1.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-brand-600 px-1 text-[10px] font-bold text-white tabular-nums transition-transform ${
                    cartBumping ? "scale-125" : "scale-100"
                  }`}
                >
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
                    <Link
                      href="/profile"
                      role="menuitem"
                      aria-label={`Mở hồ sơ của ${user.fullName}`}
                      onClick={() => setMenuOpen(false)}
                      className="block border-b border-border px-3 py-2.5 transition-colors hover:bg-brand-50 focus-visible:bg-brand-50"
                    >
                      <p className="truncate text-sm font-semibold text-ink">{user.fullName}</p>
                      <p className="truncate text-xs text-ink-muted">{user.email}</p>
                      <div className="mt-1.5">
                        <Badge variant={user.role === "ADMIN" ? "brand" : "neutral"}>
                          {user.role}
                        </Badge>
                      </div>
                    </Link>

                    <Link
                      href="/orders"
                      role="menuitem"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2 px-3 py-2 text-sm text-ink hover:bg-brand-50 hover:text-brand-800 transition-colors"
                    >
                      <PackageCheck className="h-4 w-4 text-brand-700" aria-hidden="true" />
                      Đơn hàng của tôi
                    </Link>

                    {user.role === "SHIPPER" && (
                      <Link
                        href="/shipper/orders"
                        role="menuitem"
                        onClick={() => setMenuOpen(false)}
                        className="flex items-center gap-2 px-3 py-2 text-sm text-ink hover:bg-brand-50 hover:text-brand-800 transition-colors"
                      >
                        <Truck className="h-4 w-4 text-brand-700" aria-hidden="true" />
                        Lịch sử giao hàng
                      </Link>
                    )}

                    <Link
                      href="/tickets"
                      role="menuitem"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center justify-between gap-2 px-3 py-2 text-sm text-ink hover:bg-brand-50 hover:text-brand-800 transition-colors"
                    >
                      <span className="flex items-center gap-2">
                        <TicketCheck className="h-4 w-4 text-brand-700" aria-hidden="true" />
                        Ticket hỗ trợ
                      </span>
                      {ticketUnread > 0 && (
                        <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-danger px-1.5 text-[10px] font-bold text-white tabular-nums">
                          {ticketUnread > 99 ? "99+" : ticketUnread}
                        </span>
                      )}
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
              <Link
                href="/login"
                className="inline-flex min-h-9 items-center gap-2 rounded-sm border border-brand-700 bg-brand-700 px-3 text-sm font-semibold text-white transition-colors hover:border-brand-800 hover:bg-brand-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
              >
                <User className="h-3.5 w-3.5" aria-hidden="true" />
                Đăng nhập
              </Link>
            )}
          </div>
        </div>
      </header>
    </>
  );
}
