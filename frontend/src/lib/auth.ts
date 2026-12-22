import { apiFetch } from "@/lib/api";
import type { AuthResponse, UserResponse } from "@/types/api";

const STORAGE_KEY = "giaohang_admin_session";

export interface StoredSession {
  accessToken: string;
  refreshToken: string;
  user: UserResponse;
}

export function getStoredSession(): StoredSession | null {
  if (typeof window === "undefined") {
    return null;
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as StoredSession) : null;
  } catch {
    return null;
  }
}

export function saveSession(auth: AuthResponse): StoredSession {
  const session: StoredSession = {
    accessToken: auth.accessToken,
    refreshToken: auth.refreshToken,
    user: auth.user,
  };
  if (typeof window !== "undefined") {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
  }
  return session;
}

export function clearSession(): void {
  if (typeof window !== "undefined") {
    window.localStorage.removeItem(STORAGE_KEY);
  }
}

export async function loginAdmin(email: string, password: string): Promise<StoredSession> {
  const res = await apiFetch<AuthResponse>("/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
  if (!res.data) {
    throw new Error("Không nhận được dữ liệu đăng nhập");
  }
  return saveSession(res.data);
}
