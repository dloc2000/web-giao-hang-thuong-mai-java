import type { ApiResponse, AuthResponse, UserResponse } from "@/types/api";
import { apiFetch } from "./api";

const TOKEN_STORAGE_KEY = "giaohang_access_token";
const USER_STORAGE_KEY = "giaohang_user";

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

export function saveAuthSession(auth: AuthResponse): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(TOKEN_STORAGE_KEY, auth.accessToken);
  window.localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(auth.user));
}

export function clearAuthSession(): void {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(TOKEN_STORAGE_KEY);
  window.localStorage.removeItem(USER_STORAGE_KEY);
}

export async function loginApi(email: string, password: string): Promise<ApiResponse<AuthResponse>> {
  return apiFetch<AuthResponse>("/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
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
