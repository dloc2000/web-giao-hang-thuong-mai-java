import type { ApiResponse } from "@/types/api";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8080/api/v1";
interface RequestOptions extends RequestInit { accessToken?: string; skipRefresh?: boolean }
const USER_ID_KEY = "giaohang_user_id";
const SESSION_EVENT = "giaohang_auth_session_changed";
let refreshInFlight: Promise<boolean> | null = null;

function csrfToken(): string | undefined {
  if (typeof document === "undefined") return undefined;
  const item = document.cookie.split(";").map((part) => part.trim()).find((part) => part.startsWith("XSRF-TOKEN="));
  return item ? decodeURIComponent(item.slice("XSRF-TOKEN=".length)) : undefined;
}

async function refreshSession(): Promise<boolean> {
  if (!refreshInFlight) {
    refreshInFlight = fetch(`${API_BASE_URL}/auth/refresh`, {
      method: "POST", credentials: "include",
      headers: { "Content-Type": "application/json", ...(csrfToken() ? { "X-XSRF-TOKEN": csrfToken()! } : {}) },
    }).then((response) => response.ok).catch(() => false).finally(() => { refreshInFlight = null; });
  }
  return refreshInFlight;
}

export async function apiFetch<T>(path: string, options: RequestOptions = {}): Promise<ApiResponse<T>> {
  const { accessToken: _ignoredToken, skipRefresh = false, headers, ...rest } = options;
  void _ignoredToken;
  const request = () => {
    const csrf = csrfToken();
    return fetch(`${API_BASE_URL}${path}`, {
      ...rest,
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
        ...(csrf && rest.method && !["GET", "HEAD", "OPTIONS"].includes(rest.method.toUpperCase())
          ? { "X-XSRF-TOKEN": csrf } : {}),
        ...headers,
      },
    });
  };

  let response = await request();
  if (response.status === 401 && !skipRefresh && !path.startsWith("/auth/")) {
    if (await refreshSession()) response = await request();
    else if (typeof window !== "undefined") {
      window.localStorage.removeItem(USER_ID_KEY);
      document.cookie = "XSRF-TOKEN=; Path=/; Max-Age=0; SameSite=Lax";
      window.dispatchEvent(new Event(SESSION_EVENT));
    }
  }
  const payload = (await response.json()) as ApiResponse<T>;
  if (!response.ok || !payload.success) throw payload;
  return payload;
}
