"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Bell,
  BellRing,
  CheckCheck,
  LifeBuoy,
  Mail,
  MessageSquare,
  Settings,
  Smartphone,
  X,
} from "lucide-react";
import { Alert, Button, useToast } from "@/components/ui";
import { extractApiErrorMessage, getStoredAccessToken } from "@/lib/auth";
import { isFirebaseWebConfigured, requestWebFcmToken, subscribeForegroundPush } from "@/lib/firebase";
import { formatDateTimeVI } from "@/lib/format";
import {
  fetchMyNotifications,
  fetchNotificationPreferences,
  fetchUnreadNotificationCount,
  markAllNotificationsAsRead,
  markNotificationAsRead,
  NOTIFICATIONS_UPDATED_EVENT,
  notifyNotificationsUpdated,
  registerFcmDeviceToken,
  updateNotificationPreferences,
} from "@/lib/notification-api";
import type {
  NotificationPreferenceResponse,
  NotificationResponse,
} from "@/types/api";

const PREF_ITEMS: {
  key: keyof NotificationPreferenceResponse;
  label: string;
  desc: string;
  group: "channel" | "event";
}[] = [
  {
    key: "pushEnabled",
    label: "Thông báo đẩy Firebase (Web Push)",
    desc: "Hiển thị thông báo tức thì trên trình duyệt / điện thoại",
    group: "channel",
  },
  {
    key: "emailEnabled",
    label: "Thông báo qua Email",
    desc: "Gửi email khi đặt hàng hoặc đơn hàng thay đổi trạng thái",
    group: "channel",
  },
  {
    key: "inAppEnabled",
    label: "Thông báo trong ứng dụng (Chuông)",
    desc: "Lưu thông báo vào hộp thư chuông trên thanh điều hướng",
    group: "channel",
  },
  {
    key: "orderUpdatesEnabled",
    label: "Cập nhật trạng thái đơn hàng",
    desc: "Báo khi đơn được xác nhận, đang giao, giao thành công hoặc hủy",
    group: "event",
  },
  {
    key: "paymentUpdatesEnabled",
    label: "Cập nhật thanh toán",
    desc: "Báo khi giao dịch VietQR payOS được xác nhận thành công",
    group: "event",
  },
  {
    key: "promotionEnabled",
    label: "Ưu đãi & Khuyến mãi",
    desc: "Nhận thông tin mã giảm giá và chương trình khuyến mãi mới",
    group: "event",
  },
];

export function NotificationBell() {
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [items, setItems] = useState<NotificationResponse[]>([]);
  const [loading, setLoading] = useState(false);

  const [prefs, setPrefs] = useState<NotificationPreferenceResponse | null>(null);
  const [savingPref, setSavingPref] = useState(false);
  const [enablingPush, setEnablingPush] = useState(false);
  const [prefError, setPrefError] = useState<string | null>(null);

  const wrapperRef = useRef<HTMLDivElement>(null);

  const loadUnread = useCallback(async () => {
    const token = getStoredAccessToken();
    if (!token) return;
    try {
      const res = await fetchUnreadNotificationCount(token);
      setUnreadCount(res.data?.unreadCount ?? 0);
    } catch {
      // silent
    }
  }, []);

  const loadList = useCallback(async () => {
    const token = getStoredAccessToken();
    if (!token) return;
    setLoading(true);
    try {
      const [listRes, countRes] = await Promise.all([
        fetchMyNotifications(0, 15, token),
        fetchUnreadNotificationCount(token),
      ]);
      setItems(listRes.data?.items ?? []);
      setUnreadCount(countRes.data?.unreadCount ?? 0);
    } catch {
      // silent
    } finally {
      setLoading(false);
    }
  }, []);

  const loadPreferences = useCallback(async () => {
    const token = getStoredAccessToken();
    if (!token) return;
    setPrefError(null);
    try {
      const res = await fetchNotificationPreferences(token);
      if (res.data) setPrefs(res.data);
    } catch (err) {
      setPrefError(extractApiErrorMessage(err, "Không thể tải cài đặt thông báo"));
    }
  }, []);

  useEffect(() => {
    void loadUnread();
    const timer = window.setInterval(() => {
      void loadUnread();
    }, 15000);
    const handleSync = () => {
      void loadUnread();
    };
    window.addEventListener(NOTIFICATIONS_UPDATED_EVENT, handleSync);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener(NOTIFICATIONS_UPDATED_EVENT, handleSync);
    };
  }, [loadUnread]);

  useEffect(() => {
    let unsub = () => {};
    void subscribeForegroundPush((payload) => {
      const title = payload.notification?.title || "Thông báo mới";
      const body = payload.notification?.body || "";
      toast.push({ variant: "info", title, description: body });
      void loadUnread();
      notifyNotificationsUpdated();
    }).then((fn) => {
      unsub = fn;
    });
    return () => unsub();
  }, [loadUnread, toast]);

  useEffect(() => {
    if (!open) return;
    void loadList();
    function handleOutside(event: MouseEvent) {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [open, loadList]);

  async function handleReadItem(item: NotificationResponse) {
    const token = getStoredAccessToken();
    if (!token || item.read) {
      setOpen(false);
      return;
    }
    try {
      await markNotificationAsRead(item.id, token);
      setItems((prev) => prev.map((n) => (n.id === item.id ? { ...n, read: true } : n)));
      setUnreadCount((prev) => Math.max(0, prev - 1));
      notifyNotificationsUpdated();
    } catch {
      // ignore
    } finally {
      setOpen(false);
    }
  }

  async function handleMarkAllRead() {
    const token = getStoredAccessToken();
    if (!token) return;
    try {
      await markAllNotificationsAsRead(token);
      setItems((prev) => prev.map((n) => ({ ...n, read: true })));
      setUnreadCount(0);
      notifyNotificationsUpdated();
    } catch {
      // ignore
    }
  }

  async function handleTogglePreference(key: keyof NotificationPreferenceResponse) {
    if (!prefs) return;
    const token = getStoredAccessToken();
    if (!token) return;

    const nextValue = !prefs[key];
    const optimistic = { ...prefs, [key]: nextValue };
    setPrefs(optimistic);
    setSavingPref(true);
    setPrefError(null);
    try {
      const res = await updateNotificationPreferences({ [key]: nextValue }, token);
      if (res.data) setPrefs(res.data);
    } catch (err) {
      setPrefs(prefs);
      setPrefError(extractApiErrorMessage(err, "Không thể cập nhật cài đặt"));
    } finally {
      setSavingPref(false);
    }
  }

  async function handleEnableBrowserPush() {
    const token = getStoredAccessToken();
    if (!token) return;
    if (!isFirebaseWebConfigured()) {
      setPrefError(
        "Chưa cấu hình NEXT_PUBLIC_FIREBASE_* và NEXT_PUBLIC_FIREBASE_VAPID_KEY trong frontend/.env.local."
      );
      return;
    }
    setEnablingPush(true);
    setPrefError(null);
    try {
      const fcmToken = await requestWebFcmToken();
      if (!fcmToken) {
        setPrefError("Trình duyệt chưa cấp quyền thông báo hoặc không hỗ trợ Web Push.");
        return;
      }
      await registerFcmDeviceToken(fcmToken, navigator.userAgent.slice(0, 120), token);
      toast.push({
        variant: "success",
        title: "Đã bật thông báo Firebase",
        description: "Thiết bị này đã sẵn sàng nhận Push Notification.",
      });
    } catch (err) {
      setPrefError(extractApiErrorMessage(err, "Không thể đăng ký thiết bị Firebase"));
    } finally {
      setEnablingPush(false);
    }
  }

  return (
    <>
      <div className="relative" ref={wrapperRef}>
        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          aria-label="Thông báo"
          className="relative inline-flex h-9 w-9 items-center justify-center rounded-sm border border-border bg-surface text-ink-secondary hover:border-brand-600 hover:text-brand-700 transition-colors cursor-pointer"
        >
          <Bell className="h-4 w-4" aria-hidden="true" />
          {unreadCount > 0 && (
            <span className="absolute -right-1.5 -top-1.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-danger px-1 text-[10px] font-bold text-white tabular-nums">
              {unreadCount > 99 ? "99+" : unreadCount}
            </span>
          )}
        </button>

        {open && (
          <div className="absolute right-0 mt-1.5 w-80 sm:w-96 overflow-hidden rounded-sm border border-border-strong bg-surface shadow-[var(--shadow-overlay)] z-40">
            <div className="flex items-center justify-between border-b border-border px-4 py-3">
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold text-ink">Thông báo</span>
                {unreadCount > 0 && (
                  <span className="rounded-full bg-brand-50 px-2 py-0.5 text-[11px] font-semibold text-brand-700">
                    {unreadCount} mới
                  </span>
                )}
              </div>
              <div className="flex items-center gap-1">
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={() => void handleMarkAllRead()}
                    title="Đánh dấu tất cả đã đọc"
                    className="rounded p-1.5 text-ink-muted hover:bg-surface-muted hover:text-ink"
                  >
                    <CheckCheck className="h-4 w-4" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    setSettingsOpen(true);
                    void loadPreferences();
                  }}
                  title="Cài đặt bật/tắt thông báo"
                  className="rounded p-1.5 text-ink-muted hover:bg-surface-muted hover:text-ink"
                >
                  <Settings className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="max-h-96 overflow-y-auto divide-y divide-border">
              {loading ? (
                <div className="p-6 text-center text-xs text-ink-muted">Đang tải thông báo...</div>
              ) : items.length === 0 ? (
                <div className="p-8 text-center text-xs text-ink-muted">
                  Chưa có thông báo nào.
                </div>
              ) : (
                items.map((item) => (
                  <Link
                    key={item.id}
                    href={item.linkUrl || "/orders"}
                    onClick={() => void handleReadItem(item)}
                    className={`block px-4 py-3 transition hover:bg-canvas ${
                      item.read ? "bg-surface" : "bg-brand-50/40"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className={`text-xs ${item.read ? "font-medium text-ink" : "font-bold text-ink"}`}>
                        {item.title}
                      </p>
                      {!item.read && (
                        <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-brand-600" />
                      )}
                    </div>
                    <p className="mt-1 line-clamp-2 text-xs text-ink-secondary">{item.body}</p>
                    <div className="mt-1.5 flex items-center gap-2 text-[10px] text-ink-muted">
                      <span>{formatDateTimeVI(item.createdAt)}</span>
                      {item.type === "CHAT_MESSAGE" && (
                        <span className="inline-flex items-center gap-0.5 text-sky-700 font-medium">
                          <MessageSquare className="h-2.5 w-2.5" /> Tin nhắn
                        </span>
                      )}
                      {(item.type === "TICKET_CREATED" || item.type === "TICKET_UPDATED") && (
                        <span className="inline-flex items-center gap-0.5 text-amber-700 font-medium">
                          <LifeBuoy className="h-2.5 w-2.5" /> Ticket
                        </span>
                      )}
                      {item.emailSent && (
                        <span className="inline-flex items-center gap-0.5 text-emerald-700">
                          <Mail className="h-2.5 w-2.5" /> Email
                        </span>
                      )}
                      {item.pushStatus === "SENT" && (
                        <span className="inline-flex items-center gap-0.5 text-brand-700">
                          <Smartphone className="h-2.5 w-2.5" /> Push
                        </span>
                      )}
                    </div>
                  </Link>
                ))
              )}
            </div>
          </div>
        )}
      </div>

      {/* Notification Preferences Modal */}
      {settingsOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg overflow-hidden rounded-xl border border-border bg-surface shadow-2xl">
            <div className="flex items-center justify-between border-b border-border px-5 py-4">
              <div className="flex items-center gap-2.5">
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-brand-700 text-white">
                  <BellRing className="h-4 w-4" />
                </span>
                <div>
                  <h2 className="text-base font-bold text-ink">Cài đặt thông báo</h2>
                  <p className="text-xs text-ink-muted">
                    Tùy chỉnh bật/tắt kênh nhận thông báo Firebase, Email và In-App
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSettingsOpen(false)}
                className="rounded-lg p-1.5 text-ink-muted hover:bg-surface-muted hover:text-ink"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-4 p-5">
              {prefError && <Alert variant="warning">{prefError}</Alert>}

              <div className="flex items-center justify-between rounded-lg border border-border bg-canvas px-4 py-3">
                <div>
                  <p className="text-xs font-semibold text-ink">Đăng ký thiết bị nhận Push Firebase</p>
                  <p className="text-[11px] text-ink-muted">
                    Cho phép trình duyệt nhận thông báo ngay cả khi đóng tab
                  </p>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  loading={enablingPush}
                  onClick={() => void handleEnableBrowserPush()}
                >
                  Kích hoạt Push
                </Button>
              </div>

              {prefs ? (
                <div className="divide-y divide-border rounded-lg border border-border">
                  {PREF_ITEMS.map((item) => {
                    const checked = prefs[item.key];
                    return (
                      <div
                        key={item.key}
                        className="flex items-center justify-between gap-4 px-4 py-3"
                      >
                        <div>
                          <p className="text-xs font-semibold text-ink">{item.label}</p>
                          <p className="text-[11px] text-ink-muted">{item.desc}</p>
                        </div>
                        <button
                          type="button"
                          role="switch"
                          aria-checked={checked}
                          disabled={savingPref}
                          onClick={() => void handleTogglePreference(item.key)}
                          className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full transition-colors ${
                            checked ? "bg-brand-600" : "bg-slate-300"
                          }`}
                        >
                          <span
                            className={`inline-block h-5 w-5 translate-y-0.5 rounded-full bg-white shadow transition-transform ${
                              checked ? "translate-x-5" : "translate-x-0.5"
                            }`}
                          />
                        </button>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="py-6 text-center text-xs text-ink-muted">Đang tải cài đặt...</p>
              )}
            </div>

            <div className="flex justify-end border-t border-border bg-canvas px-5 py-3">
              <Button size="sm" onClick={() => setSettingsOpen(false)}>
                Xong
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
