import type {
  ApiResponse,
  CheckoutRequest,
  OrderResponse,
  PageResponse,
} from "@/types/api";
import { apiFetch } from "./api";

export function checkoutOrder(
  payload: CheckoutRequest,
  accessToken?: string
): Promise<ApiResponse<OrderResponse>> {
  return apiFetch<OrderResponse>("/orders/checkout", {
    method: "POST",
    body: JSON.stringify(payload),
    accessToken,
  });
}

export function fetchMyOrders(
  page = 0,
  size = 10,
  accessToken?: string
): Promise<ApiResponse<PageResponse<OrderResponse>>> {
  return apiFetch<PageResponse<OrderResponse>>(`/orders/me?page=${page}&size=${size}`, {
    accessToken,
  });
}

export function fetchMyOrderById(
  orderId: string,
  accessToken?: string
): Promise<ApiResponse<OrderResponse>> {
  return apiFetch<OrderResponse>(`/orders/me/${orderId}`, { accessToken });
}
