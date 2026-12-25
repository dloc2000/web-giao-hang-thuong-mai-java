import type { ApiResponse, AuthResponse, UserResponse } from "@/types/api";
import { apiFetch } from "./api";

const USER_ID_KEY = "giaohang_user_id";
export const AUTH_SESSION_CHANGED_EVENT = "giaohang_auth_session_changed";
let currentUser: UserResponse | null = null;
let userLoad: Promise<UserResponse | null> | null = null;

export function getStoredAccessToken(): string | undefined {
  if (typeof window === "undefined") return undefined;
  return window.localStorage.getItem(USER_ID_KEY) ? "cookie-session" : undefined;
}

export function getStoredUser(): UserResponse | null {
  if (typeof window !== "undefined" && !currentUser && window.localStorage.getItem(USER_ID_KEY)) {
    void getCurrentUser();
  }
  return currentUser;
}

export async function getCurrentUser(): Promise<UserResponse | null> {
  if (currentUser) return currentUser;
  if (typeof window === "undefined" || !window.localStorage.getItem(USER_ID_KEY)) return null;
  if (!userLoad) {
    userLoad = apiFetch<UserResponse>("/users/me").then((response) => {
      currentUser = response.data ?? null;
      window.dispatchEvent(new Event(AUTH_SESSION_CHANGED_EVENT));
      return currentUser;
    }).catch(() => {
      clearLocalAuth();
      return null;
    }).finally(() => { userLoad = null; });
  }
  return userLoad;
}

export function saveAuthSession(session: AuthResponse): void {
  if (typeof window === "undefined") return;
  currentUser = session;
  window.localStorage.setItem(USER_ID_KEY, session.id);
  removeLegacyCredentials();
  window.dispatchEvent(new Event(AUTH_SESSION_CHANGED_EVENT));
}

export function updateCachedUser(user: UserResponse): void {
  currentUser = user;
  if (typeof window !== "undefined") window.dispatchEvent(new Event(AUTH_SESSION_CHANGED_EVENT));
}

export async function clearAuthSession(): Promise<void> {
  if (typeof window === "undefined") return;
  try { await apiFetch<void>("/auth/logout", { method: "POST", skipRefresh: true }); } catch { /* clear local marker regardless */ }
  clearLocalAuth();
}

function clearLocalAuth(): void {
  if (typeof window === "undefined") return;
  currentUser = null;
  userLoad = null;
  window.localStorage.removeItem(USER_ID_KEY);
  removeLegacyCredentials();
  window.dispatchEvent(new Event(AUTH_SESSION_CHANGED_EVENT));
}

function removeLegacyCredentials(): void {
  window.localStorage.removeItem("giaohang_access_token");
  window.localStorage.removeItem("giaohang_refresh_token");
  window.localStorage.removeItem("giaohang_user");
}

if (typeof window !== "undefined") {
  removeLegacyCredentials();
  window.addEventListener(AUTH_SESSION_CHANGED_EVENT, () => {
    if (!window.localStorage.getItem(USER_ID_KEY)) currentUser = null;
  });
}

export async function loginApi(email: string, password: string): Promise<ApiResponse<AuthResponse>> {
  return apiFetch<AuthResponse>("/auth/login", {
    method: "POST", body: JSON.stringify({ email, password }), skipRefresh: true,
  });
}

export async function registerApi(input: {
  fullName: string; email: string; password: string; phone?: string;
}): Promise<ApiResponse<AuthResponse>> {
  return apiFetch<AuthResponse>("/auth/register", {
    method: "POST", body: JSON.stringify(input), skipRefresh: true,
  });
}

export async function updateProfileApi(input: { fullName: string; phone?: string }): Promise<ApiResponse<UserResponse>> {
  return apiFetch<UserResponse>("/users/me", { method: "PUT", body: JSON.stringify(input) });
}

export function extractApiErrorMessage(err: unknown, fallback = "Đã xảy ra lỗi, vui lòng thử lại"): string {
  if (err instanceof TypeError && err.message.toLowerCase().includes("fetch")) {
    return "Không kết nối được tới Backend API (http://localhost:8080). Hãy kiểm tra server Spring Boot đã chạy và cấu hình CORS.";
  }
  if (err && typeof err === "object") {
    const maybeApi = err as { message?: string; errors?: Record<string, string> };
    const firstFieldError = maybeApi.errors && Object.values(maybeApi.errors)[0];
    if (firstFieldError) return firstFieldError;
    if (typeof maybeApi.message === "string" && maybeApi.message.trim()) return maybeApi.message;
  }
  return fallback;
}
