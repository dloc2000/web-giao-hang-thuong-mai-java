import type {
  ApiResponse,
  NotificationPreferenceResponse,
  NotificationResponse,
  PageResponse,
  UpdateNotificationPreferenceRequest,
} from "@/types/api";
import { apiFetch } from "./api";

export const NOTIFICATIONS_UPDATED_EVENT = "giaohang:notifications-updated";

export interface NotificationUnreadSummary {
  unreadCount: number;
  chatUnreadCount?: number;
  ticketUnreadCount?: number;
}

export function notifyNotificationsUpdated(): void {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(NOTIFICATIONS_UPDATED_EVENT));
  }
}

export function fetchMyNotifications(
  page = 0,
  size = 15,
  accessToken?: string
): Promise<ApiResponse<PageResponse<NotificationResponse>>> {
  return apiFetch<PageResponse<NotificationResponse>>(
    `/notifications?page=${page}&size=${size}`,
    { accessToken }
  );
}

export function fetchUnreadNotificationCount(
  accessToken?: string
): Promise<ApiResponse<NotificationUnreadSummary>> {
  return apiFetch<NotificationUnreadSummary>("/notifications/unread-count", {
    accessToken,
  });
}

export function markNotificationsReadByCategory(
  category: "CHAT" | "TICKET",
  accessToken?: string
): Promise<ApiResponse<{ updated: number }>> {
  return apiFetch<{ updated: number }>(
    `/notifications/read-by-category?category=${encodeURIComponent(category)}`,
    {
      method: "PATCH",
      accessToken,
    }
  );
}

export function markNotificationAsRead(
  id: string,
  accessToken?: string
): Promise<ApiResponse<NotificationResponse>> {
  return apiFetch<NotificationResponse>(`/notifications/${id}/read`, {
    method: "PATCH",
    accessToken,
  });
}

export function markAllNotificationsAsRead(
  accessToken?: string
): Promise<ApiResponse<{ updated: number }>> {
  return apiFetch<{ updated: number }>("/notifications/read-all", {
    method: "PATCH",
    accessToken,
  });
}

export function fetchNotificationPreferences(
  accessToken?: string
): Promise<ApiResponse<NotificationPreferenceResponse>> {
  return apiFetch<NotificationPreferenceResponse>("/notifications/preferences", {
    accessToken,
  });
}

export function updateNotificationPreferences(
  payload: UpdateNotificationPreferenceRequest,
  accessToken?: string
): Promise<ApiResponse<NotificationPreferenceResponse>> {
  return apiFetch<NotificationPreferenceResponse>("/notifications/preferences", {
    method: "PUT",
    body: JSON.stringify(payload),
    accessToken,
  });
}

export function registerFcmDeviceToken(
  fcmToken: string,
  deviceName: string,
  accessToken?: string
): Promise<ApiResponse<void>> {
  return apiFetch<void>("/notifications/devices", {
    method: "POST",
    body: JSON.stringify({ fcmToken, platform: "WEB", deviceName }),
    accessToken,
  });
}

export function deactivateFcmDeviceToken(
  fcmToken: string,
  accessToken?: string
): Promise<ApiResponse<void>> {
  return apiFetch<void>(
    `/notifications/devices?fcmToken=${encodeURIComponent(fcmToken)}`,
    {
      method: "DELETE",
      accessToken,
    }
  );
}
