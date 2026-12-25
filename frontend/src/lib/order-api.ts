import type {
  ApiResponse,
  CheckoutRequest,
  OrderResponse,
  PageResponse,
} from "@/types/api";
import { apiFetch } from "./api";
import type { OrderStatus } from "@/types/api";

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

export function fetchAdminOrders(page = 0, size = 20): Promise<ApiResponse<PageResponse<OrderResponse>>> {
  return apiFetch<PageResponse<OrderResponse>>(`/orders/admin?page=${page}&size=${size}`);
}

export function fetchShipperOrders(page = 0, size = 20): Promise<ApiResponse<PageResponse<OrderResponse>>> {
  return apiFetch<PageResponse<OrderResponse>>(`/orders/shipper/me?page=${page}&size=${size}`);
}

export function updateAdminOrderStatus(orderId: string, status: OrderStatus): Promise<ApiResponse<OrderResponse>> {
  return apiFetch<OrderResponse>(`/orders/${orderId}/status`, { method: "PATCH", body: JSON.stringify({ status }) });
}

export function updateShipperOrderStatus(orderId: string, status: OrderStatus): Promise<ApiResponse<OrderResponse>> {
  return apiFetch<OrderResponse>(`/orders/${orderId}/status`, { method: "PATCH", body: JSON.stringify({ status }) });
}

export function assignOrderShipper(orderId: string, shipperId: string): Promise<ApiResponse<OrderResponse>> {
  return apiFetch<OrderResponse>(`/orders/${orderId}/shipper`, { method: "PATCH", body: JSON.stringify({ shipperId }) });
}
