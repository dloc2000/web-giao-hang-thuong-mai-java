import type {
  AddCartItemRequest,
  ApiResponse,
  CartResponse,
  UpdateCartItemRequest,
} from "@/types/api";
import { apiFetch } from "./api";

export const CART_UPDATED_EVENT = "giaohang:cart-updated";

export function notifyCartUpdated(): void {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(CART_UPDATED_EVENT));
  }
}

export function fetchCart(accessToken?: string): Promise<ApiResponse<CartResponse>> {
  return apiFetch<CartResponse>("/cart", { accessToken });
}

export function addCartItem(
  payload: AddCartItemRequest,
  accessToken?: string
): Promise<ApiResponse<CartResponse>> {
  return apiFetch<CartResponse>("/cart/items", {
    method: "POST",
    body: JSON.stringify(payload),
    accessToken,
  });
}

export function updateCartItemQuantity(
  itemId: string,
  payload: UpdateCartItemRequest,
  accessToken?: string
): Promise<ApiResponse<CartResponse>> {
  return apiFetch<CartResponse>(`/cart/items/${itemId}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
    accessToken,
  });
}

export function removeCartItem(
  itemId: string,
  accessToken?: string
): Promise<ApiResponse<CartResponse>> {
  return apiFetch<CartResponse>(`/cart/items/${itemId}`, {
    method: "DELETE",
    accessToken,
  });
}

export function clearCart(accessToken?: string): Promise<ApiResponse<CartResponse>> {
  return apiFetch<CartResponse>("/cart", {
    method: "DELETE",
    accessToken,
  });
}
