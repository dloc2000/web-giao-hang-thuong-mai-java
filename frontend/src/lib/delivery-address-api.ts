import type { ApiResponse } from "@/types/api";
import { apiFetch } from "@/lib/api";

export interface DeliveryAddress {
  id: string;
  label: string;
  recipientName: string;
  recipientPhone: string;
  province: string;
  ward: string;
  streetAddress: string;
  defaultAddress: boolean;
  createdAt: string;
  updatedAt: string;
}

export type DeliveryAddressInput = Omit<DeliveryAddress, "id" | "createdAt" | "updatedAt">;

export function fetchMyDeliveryAddresses(): Promise<ApiResponse<DeliveryAddress[]>> {
  return apiFetch<DeliveryAddress[]>("/users/me/addresses");
}

export function createMyDeliveryAddress(input: DeliveryAddressInput): Promise<ApiResponse<DeliveryAddress>> {
  return apiFetch<DeliveryAddress>("/users/me/addresses", { method: "POST", body: JSON.stringify(input) });
}

export function updateMyDeliveryAddress(id: string, input: DeliveryAddressInput): Promise<ApiResponse<DeliveryAddress>> {
  return apiFetch<DeliveryAddress>(`/users/me/addresses/${id}`, { method: "PUT", body: JSON.stringify(input) });
}

export function setMyDefaultDeliveryAddress(id: string): Promise<ApiResponse<DeliveryAddress>> {
  return apiFetch<DeliveryAddress>(`/users/me/addresses/${id}/default`, { method: "PATCH" });
}

export function deleteMyDeliveryAddress(id: string): Promise<ApiResponse<void>> {
  return apiFetch<void>(`/users/me/addresses/${id}`, { method: "DELETE" });
}
