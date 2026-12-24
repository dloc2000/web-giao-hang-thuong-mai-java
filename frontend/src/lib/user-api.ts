import type { ApiResponse, PageResponse, Role, UserResponse } from "@/types/api";
import { apiFetch } from "./api";

export interface UserSummaryResponse {
  totalUsers: number;
  activeUsers: number;
  lockedUsers: number;
}

export interface AdminUpdateUserRequest {
  fullName: string;
  phone?: string;
  role: Role;
  password?: string;
}

export interface AdminCreateUserRequest {
  fullName: string;
  email: string;
  password: string;
  role: Role;
}

export function createAdminUser(payload: AdminCreateUserRequest): Promise<ApiResponse<UserResponse>> {
  return apiFetch<UserResponse>("/users", { method: "POST", body: JSON.stringify(payload) });
}

export function fetchAdminUsers(params: {
  keyword?: string;
  role?: Role | "";
  active?: boolean | "";
  page?: number;
  size?: number;
}): Promise<ApiResponse<PageResponse<UserResponse>>> {
  const search = new URLSearchParams({ page: String(params.page ?? 0), size: String(params.size ?? 10) });
  if (params.keyword?.trim()) search.set("keyword", params.keyword.trim());
  if (params.role) search.set("role", params.role);
  if (params.active !== "" && params.active !== undefined) search.set("active", String(params.active));
  return apiFetch<PageResponse<UserResponse>>(`/users?${search.toString()}`);
}

export function fetchAdminUserSummary(): Promise<ApiResponse<UserSummaryResponse>> {
  return apiFetch<UserSummaryResponse>("/users/summary");
}

export function updateAdminUser(id: string, payload: AdminUpdateUserRequest): Promise<ApiResponse<UserResponse>> {
  return apiFetch<UserResponse>(`/users/${id}`, { method: "PATCH", body: JSON.stringify(payload) });
}

export function updateAdminUserStatus(id: string, active: boolean): Promise<ApiResponse<UserResponse>> {
  return apiFetch<UserResponse>(`/users/${id}/status`, {
    method: "PATCH",
    body: JSON.stringify({ active }),
  });
}
