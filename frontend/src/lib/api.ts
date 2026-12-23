import type { ApiResponse } from "@/types/api";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8080/api/v1";

interface RequestOptions extends RequestInit {
  accessToken?: string;
}

const ACCESS_KEY = "giaohang_access_token";
const REFRESH_KEY = "giaohang_refresh_token";
const USER_KEY = "giaohang_user";
const SESSION_EVENT = "giaohang_auth_session_changed";
let refreshInFlight: Promise<string | null> | null = null;

async function refreshAccessToken(): Promise<string | null> {
  if (typeof window === "undefined") return null;
  const refreshToken = window.localStorage.getItem(REFRESH_KEY);
  if (!refreshToken) return null;
  if (!refreshInFlight) {
    refreshInFlight = fetch(`${API_BASE_URL}/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken }),
    }).then(async (response) => {
      if (!response.ok) return null;
      const payload = await response.json();
      if (!payload.success || !payload.data?.accessToken) return null;
      const session = payload.data;
      window.localStorage.setItem(ACCESS_KEY, session.accessToken);
      window.localStorage.setItem(REFRESH_KEY, session.refreshToken);
      window.localStorage.setItem(USER_KEY, JSON.stringify(session.user));
      window.dispatchEvent(new Event(SESSION_EVENT));
      return session.accessToken as string;
    }).catch(() => null).finally(() => { refreshInFlight = null; });
  }
  return refreshInFlight;
}

export async function apiFetch<T>(path: string, options: RequestOptions = {}): Promise<ApiResponse<T>> {
  const { accessToken, headers, ...rest } = options;

  const token = accessToken ?? (typeof window !== "undefined" ? window.localStorage.getItem(ACCESS_KEY) ?? undefined : undefined);
  const request = (bearer?: string) => fetch(`${API_BASE_URL}${path}`, {
    ...rest,
    headers: { "Content-Type": "application/json", ...(bearer ? { Authorization: `Bearer ${bearer}` } : {}), ...headers },
  });

  let response = await request(token);
  if (response.status === 401 && !path.startsWith("/auth/")) {
    const refreshedToken = await refreshAccessToken();
    if (refreshedToken) response = await request(refreshedToken);
    else if (typeof window !== "undefined") {
      window.localStorage.removeItem(ACCESS_KEY);
      window.localStorage.removeItem(REFRESH_KEY);
      window.localStorage.removeItem(USER_KEY);
      window.dispatchEvent(new Event(SESSION_EVENT));
    }
  }

  const payload = (await response.json()) as ApiResponse<T>;
  if (!response.ok || !payload.success) {
    throw payload;
  }

  return payload;
}
