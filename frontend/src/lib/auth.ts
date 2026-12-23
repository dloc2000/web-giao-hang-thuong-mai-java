import type { ApiResponse, AuthResponse, UserResponse } from "@/types/api";
import { apiFetch } from "./api";

const TOKEN_STORAGE_KEY = "giaohang_access_token";
const REFRESH_TOKEN_STORAGE_KEY = "giaohang_refresh_token";
const USER_STORAGE_KEY = "giaohang_user";
export const AUTH_SESSION_CHANGED_EVENT = "giaohang_auth_session_changed";

export function getStoredAccessToken(): string | undefined {
  if (typeof window === "undefined") return undefined;
  return window.localStorage.getItem(TOKEN_STORAGE_KEY) ?? undefined;
}

export function getStoredUser(): UserResponse | null {
  if (typeof window === "undefined") return null;
  const raw = window.localStorage.getItem(USER_STORAGE_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as UserResponse;
  } catch {
    return null;
  }
}

export function saveAuthSession(session: AuthResponse): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(TOKEN_STORAGE_KEY, session.accessToken);
  window.localStorage.setItem(REFRESH_TOKEN_STORAGE_KEY, session.refreshToken);
  window.localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(session.user));
  window.dispatchEvent(new Event(AUTH_SESSION_CHANGED_EVENT));
}

export function clearAuthSession(): void {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(TOKEN_STORAGE_KEY);
  window.localStorage.removeItem(REFRESH_TOKEN_STORAGE_KEY);
  window.localStorage.removeItem(USER_STORAGE_KEY);
  window.dispatchEvent(new Event(AUTH_SESSION_CHANGED_EVENT));
}

export async function loginApi(email: string, password: string): Promise<ApiResponse<AuthResponse>> {
  return apiFetch<AuthResponse>("/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
}

export async function registerApi(input: {
  fullName: string;
  email: string;
  password: string;
  phone?: string;
}): Promise<ApiResponse<AuthResponse>> {
  return apiFetch<AuthResponse>("/auth/register", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export async function forgotPasswordApi(email: string): Promise<ApiResponse<null>> {
  return apiFetch<null>("/auth/forgot-password", {
    method: "POST",
    body: JSON.stringify({ email, purpose: "PASSWORD_RESET" }),
  });
}

export async function resetPasswordApi(email: string, code: string, newPassword: string): Promise<ApiResponse<null>> {
  return apiFetch<null>("/auth/reset-password", {
    method: "POST",
    body: JSON.stringify({ email, code, newPassword }),
  });
}

export async function updateProfileApi(input: { fullName: string; phone?: string }): Promise<ApiResponse<UserResponse>> {
  return apiFetch<UserResponse>("/users/me", {
    method: "PUT",
    body: JSON.stringify(input),
  });
}

export function extractApiErrorMessage(err: unknown, fallback = "Đã xảy ra lỗi, vui lòng thử lại"): string {
  if (err instanceof TypeError && err.message.toLowerCase().includes("fetch")) {
    return "Không kết nối được tới Backend API (http://localhost:8080). Hãy kiểm tra server Spring Boot đã chạy và cấu hình CORS.";
  }
  if (err && typeof err === "object") {
    const maybeApi = err as { message?: string; errors?: Record<string, string> };
    if (maybeApi.errors) {
      const firstFieldError = Object.values(maybeApi.errors)[0];
      if (firstFieldError) return firstFieldError;
    }
    if (typeof maybeApi.message === "string" && maybeApi.message.trim()) {
      return maybeApi.message;
    }
  }
  return fallback;
}
