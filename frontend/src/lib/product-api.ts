import type {
  AdjustStockRequest,
  ApiResponse,
  CategoryRequest,
  CategoryResponse,
  InventoryMovementResponse,
  PageResponse,
  ProductQueryParams,
  ProductRequest,
  ProductResponse,
  ProductSummaryResponse,
} from "@/types/api";
import { apiFetch } from "./api";

export function fetchCategories(
  includeInactive = false,
  accessToken?: string
): Promise<ApiResponse<CategoryResponse[]>> {
  const query = includeInactive ? "?includeInactive=true" : "";
  return apiFetch<CategoryResponse[]>(`/categories${query}`, { accessToken });
}

export function fetchCategoryById(id: string): Promise<ApiResponse<CategoryResponse>> {
  return apiFetch<CategoryResponse>(`/categories/${id}`);
}

export function createCategory(
  payload: CategoryRequest,
  accessToken?: string
): Promise<ApiResponse<CategoryResponse>> {
  return apiFetch<CategoryResponse>("/categories", {
    method: "POST",
    body: JSON.stringify(payload),
    accessToken,
  });
}

export function updateCategory(
  id: string,
  payload: CategoryRequest,
  accessToken?: string
): Promise<ApiResponse<CategoryResponse>> {
  return apiFetch<CategoryResponse>(`/categories/${id}`, {
    method: "PUT",
    body: JSON.stringify(payload),
    accessToken,
  });
}

export function deleteCategory(id: string, accessToken?: string): Promise<ApiResponse<void>> {
  return apiFetch<void>(`/categories/${id}`, {
    method: "DELETE",
    accessToken,
  });
}

export function fetchProducts(
  params: ProductQueryParams = {},
  accessToken?: string
): Promise<ApiResponse<PageResponse<ProductResponse>>> {
  const searchParams = new URLSearchParams();
  if (params.keyword?.trim()) searchParams.set("keyword", params.keyword.trim());
  if (params.categoryId) searchParams.set("categoryId", params.categoryId);
  if (typeof params.minPrice === "number") searchParams.set("minPrice", String(params.minPrice));
  if (typeof params.maxPrice === "number") searchParams.set("maxPrice", String(params.maxPrice));
  if (typeof params.active === "boolean") searchParams.set("active", String(params.active));
  if (typeof params.page === "number") searchParams.set("page", String(params.page));
  if (typeof params.size === "number") searchParams.set("size", String(params.size));
  if (params.sort) searchParams.set("sort", params.sort);

  const query = searchParams.toString();
  return apiFetch<PageResponse<ProductResponse>>(`/products${query ? `?${query}` : ""}`, {
    accessToken,
  });
}

export function fetchProductById(id: string): Promise<ApiResponse<ProductResponse>> {
  return apiFetch<ProductResponse>(`/products/${id}`);
}

export function createProduct(
  payload: ProductRequest,
  accessToken?: string
): Promise<ApiResponse<ProductResponse>> {
  return apiFetch<ProductResponse>("/products", {
    method: "POST",
    body: JSON.stringify(payload),
    accessToken,
  });
}

export function updateProduct(
  id: string,
  payload: ProductRequest,
  accessToken?: string
): Promise<ApiResponse<ProductResponse>> {
  return apiFetch<ProductResponse>(`/products/${id}`, {
    method: "PUT",
    body: JSON.stringify(payload),
    accessToken,
  });
}

export function adjustProductStock(
  id: string,
  payload: AdjustStockRequest,
  accessToken?: string
): Promise<ApiResponse<ProductResponse>> {
  return apiFetch<ProductResponse>(`/products/${id}/stock`, {
    method: "PATCH",
    body: JSON.stringify(payload),
    accessToken,
  });
}

export function deleteProduct(id: string, accessToken?: string): Promise<ApiResponse<void>> {
  return apiFetch<void>(`/products/${id}`, {
    method: "DELETE",
    accessToken,
  });
}

export function fetchProductSummary(): Promise<ApiResponse<ProductSummaryResponse>> {
  return apiFetch<ProductSummaryResponse>("/products/summary");
}

export function adjustVariantStock(
  variantId: string,
  payload: AdjustStockRequest,
  accessToken?: string
): Promise<ApiResponse<ProductResponse>> {
  return apiFetch<ProductResponse>(`/products/variants/${variantId}/stock`, {
    method: "PATCH",
    body: JSON.stringify(payload),
    accessToken,
  });
}

export function fetchInventoryMovements(
  productId: string,
  accessToken?: string
): Promise<ApiResponse<PageResponse<InventoryMovementResponse>>> {
  return apiFetch<PageResponse<InventoryMovementResponse>>(
    `/products/${productId}/inventory-movements?page=0&size=20`,
    { accessToken }
  );
}

export async function uploadProductImage(
  file: File,
  accessToken?: string
): Promise<ApiResponse<{ url: string; fileName: string }>> {
  void accessToken;
  const baseUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8080/api/v1";
  const formData = new FormData();
  formData.append("file", file);
  const csrfCookie = typeof document === "undefined" ? "" : document.cookie.split(";")
    .map((part) => part.trim()).find((part) => part.startsWith("XSRF-TOKEN="))?.slice("XSRF-TOKEN=".length) ?? "";

  const response = await fetch(`${baseUrl}/uploads/images`, {
    method: "POST",
    credentials: "include",
    headers: csrfCookie ? { "X-XSRF-TOKEN": decodeURIComponent(csrfCookie) } : undefined,
    body: formData,
  });

  const payload = (await response.json()) as ApiResponse<{ url: string; fileName: string }>;
  if (!response.ok || !payload.success) {
    throw payload;
  }
  return payload;
}
