import type { ApiResponse, PaymentResponse } from "@/types/api";
import { apiFetch } from "./api";

export function createPayOsPayment(
  orderId: string,
  accessToken?: string
): Promise<ApiResponse<PaymentResponse>> {
  return apiFetch<PaymentResponse>("/payments/payos/create", {
    method: "POST",
    body: JSON.stringify({ orderId }),
    accessToken,
  });
}

export function fetchOrderPayment(
  orderId: string,
  accessToken?: string
): Promise<ApiResponse<PaymentResponse>> {
  return apiFetch<PaymentResponse>(`/payments/orders/${orderId}`, {
    accessToken,
  });
}

export function cancelOrderPayment(
  orderId: string,
  reason?: string,
  accessToken?: string
): Promise<ApiResponse<PaymentResponse>> {
  return apiFetch<PaymentResponse>(`/payments/orders/${orderId}/cancel`, {
    method: "POST",
    body: JSON.stringify({ reason }),
    accessToken,
  });
}
