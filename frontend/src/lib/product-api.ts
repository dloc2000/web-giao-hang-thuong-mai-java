import { apiFetch } from "@/lib/api";
import type { PageResponse } from "@/types/api";
import type {
  CategoryRequest,
  CategoryResponse,
  InventoryAdjustmentRequest,
  InventoryMovementResponse,
  ProductRequest,
  ProductResponse,
  ProductStatus,
  ProductSummaryResponse,
  ProductVariantResponse,
} from "@/types/product";

export interface ProductQueryParams {
  keyword?: string;
  categoryId?: string;
  status?: ProductStatus | "";
  page?: number;
  size?: number;
  sortBy?: string;
  sortDir?: "asc" | "desc";
}

export async function fetchCategories(activeOnly = false): Promise<CategoryResponse[]> {
  const res = await apiFetch<CategoryResponse[]>(`/categories?activeOnly=${activeOnly}`);
  return res.data ?? [];
}

export async function createCategory(payload: CategoryRequest, accessToken: string): Promise<CategoryResponse> {
  const res = await apiFetch<CategoryResponse>("/categories", {
    method: "POST",
    accessToken,
    body: JSON.stringify(payload),
  });
  return res.data!;
}

export async function updateCategory(
  id: string,
  payload: CategoryRequest,
  accessToken: string
): Promise<CategoryResponse> {
  const res = await apiFetch<CategoryResponse>(`/categories/${id}`, {
    method: "PUT",
    accessToken,
    body: JSON.stringify(payload),
  });
  return res.data!;
}

export async function deleteCategory(id: string, accessToken: string): Promise<void> {
  await apiFetch<void>(`/categories/${id}`, {
    method: "DELETE",
    accessToken,
  });
}

export async function fetchProducts(params: ProductQueryParams = {}): Promise<PageResponse<ProductResponse>> {
  const searchParams = new URLSearchParams();
  if (params.keyword?.trim()) searchParams.set("keyword", params.keyword.trim());
  if (params.categoryId) searchParams.set("categoryId", params.categoryId);
  if (params.status) searchParams.set("status", params.status);
  searchParams.set("page", String(params.page ?? 0));
  searchParams.set("size", String(params.size ?? 12));
  if (params.sortBy) searchParams.set("sortBy", params.sortBy);
  if (params.sortDir) searchParams.set("sortDir", params.sortDir);

  const res = await apiFetch<PageResponse<ProductResponse>>(`/products?${searchParams.toString()}`);
  return (
    res.data ?? {
      items: [],
      page: 0,
      size: 12,
      totalElements: 0,
      totalPages: 0,
      last: true,
    }
  );
}

export async function fetchProductSummary(): Promise<ProductSummaryResponse> {
  const res = await apiFetch<ProductSummaryResponse>("/products/summary");
  return (
    res.data ?? {
      totalProducts: 0,
      activeProducts: 0,
      draftProducts: 0,
      lowStockVariants: 0,
      totalStockQuantity: 0,
    }
  );
}

export async function createProduct(payload: ProductRequest, accessToken: string): Promise<ProductResponse> {
  const res = await apiFetch<ProductResponse>("/products", {
    method: "POST",
    accessToken,
    body: JSON.stringify(payload),
  });
  return res.data!;
}

export async function updateProduct(
  id: string,
  payload: ProductRequest,
  accessToken: string
): Promise<ProductResponse> {
  const res = await apiFetch<ProductResponse>(`/products/${id}`, {
    method: "PUT",
    accessToken,
    body: JSON.stringify(payload),
  });
  return res.data!;
}

export async function updateProductStatus(
  id: string,
  status: ProductStatus,
  accessToken: string
): Promise<ProductResponse> {
  const res = await apiFetch<ProductResponse>(`/products/${id}/status`, {
    method: "PATCH",
    accessToken,
    body: JSON.stringify({ status }),
  });
  return res.data!;
}

export async function deleteProduct(id: string, accessToken: string): Promise<void> {
  await apiFetch<void>(`/products/${id}`, {
    method: "DELETE",
    accessToken,
  });
}

export async function adjustVariantInventory(
  variantId: string,
  payload: InventoryAdjustmentRequest,
  accessToken: string
): Promise<ProductVariantResponse> {
  const res = await apiFetch<ProductVariantResponse>(`/products/variants/${variantId}/inventory`, {
    method: "POST",
    accessToken,
    body: JSON.stringify(payload),
  });
  return res.data!;
}

export async function fetchInventoryMovements(
  variantId: string,
  accessToken: string
): Promise<PageResponse<InventoryMovementResponse>> {
  const res = await apiFetch<PageResponse<InventoryMovementResponse>>(
    `/products/variants/${variantId}/inventory-movements?page=0&size=20`,
    { accessToken }
  );
  return (
    res.data ?? {
      items: [],
      page: 0,
      size: 20,
      totalElements: 0,
      totalPages: 0,
      last: true,
    }
  );
}
