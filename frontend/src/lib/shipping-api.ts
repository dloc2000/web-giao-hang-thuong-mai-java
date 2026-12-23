import type {
  ApiResponse,
  ShippingFeeRequest,
  ShippingFeeResponse,
} from "@/types/api";
import { apiFetch } from "./api";

export function calculateShippingFee(
  payload: ShippingFeeRequest
): Promise<ApiResponse<ShippingFeeResponse>> {
  return apiFetch<ShippingFeeResponse>("/shipping/fee", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function calculateCartShippingFee(
  payload: ShippingFeeRequest,
  accessToken?: string
): Promise<ApiResponse<ShippingFeeResponse>> {
  return apiFetch<ShippingFeeResponse>("/shipping/fee/cart", {
    method: "POST",
    body: JSON.stringify(payload),
    accessToken,
  });
}
