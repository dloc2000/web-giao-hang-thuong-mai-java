export type ProductStatus = "DRAFT" | "ACTIVE" | "INACTIVE" | "ARCHIVED";

export type InventoryMovementType =
  | "IMPORT"
  | "RESERVE"
  | "RELEASE"
  | "DEDUCT"
  | "RETURN"
  | "ADJUSTMENT";

export interface CategoryResponse {
  id: string;
  parentId?: string | null;
  parentName?: string | null;
  name: string;
  slug: string;
  description?: string | null;
  imageUrl?: string | null;
  sortOrder: number;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ProductVariantResponse {
  id: string;
  sku: string;
  name: string;
  attributes: Record<string, string>;
  price: number;
  compareAtPrice?: number | null;
  stockQuantity: number;
  reservedQuantity: number;
  availableStock: number;
  weightGrams: number;
  lengthCm?: number | null;
  widthCm?: number | null;
  heightCm?: number | null;
  active: boolean;
}

export interface ProductImageResponse {
  id: string;
  variantId?: string | null;
  imageUrl: string;
  altText?: string | null;
  primary: boolean;
  sortOrder: number;
}

export interface ProductResponse {
  id: string;
  categoryId: string;
  categoryName: string;
  name: string;
  slug: string;
  shortDescription?: string | null;
  description?: string | null;
  brand?: string | null;
  status: ProductStatus;
  ratingAvg: number;
  ratingCount: number;
  soldCount: number;
  minPrice: number;
  maxPrice: number;
  totalStock: number;
  totalAvailableStock: number;
  thumbnailUrl?: string | null;
  variants: ProductVariantResponse[];
  images: ProductImageResponse[];
  createdAt: string;
  updatedAt: string;
}

export interface ProductSummaryResponse {
  totalProducts: number;
  activeProducts: number;
  draftProducts: number;
  lowStockVariants: number;
  totalStockQuantity: number;
}

export interface InventoryMovementResponse {
  id: string;
  variantId: string;
  sku: string;
  movementType: InventoryMovementType;
  quantityDelta: number;
  stockAfter: number;
  referenceType?: string | null;
  referenceId?: string | null;
  note?: string | null;
  createdBy?: string | null;
  createdAt: string;
}

export interface CategoryRequest {
  parentId?: string | null;
  name: string;
  slug?: string;
  description?: string;
  imageUrl?: string;
  sortOrder?: number;
  active?: boolean;
}

export interface ProductVariantRequest {
  id?: string;
  sku: string;
  name: string;
  attributes?: Record<string, string>;
  price: number;
  compareAtPrice?: number | null;
  stockQuantity: number;
  weightGrams?: number;
  lengthCm?: number | null;
  widthCm?: number | null;
  heightCm?: number | null;
  active?: boolean;
}

export interface ProductImageRequest {
  id?: string;
  imageUrl: string;
  altText?: string;
  primary?: boolean;
  sortOrder?: number;
}

export interface ProductRequest {
  categoryId: string;
  name: string;
  slug?: string;
  shortDescription?: string;
  description?: string;
  brand?: string;
  status?: ProductStatus;
  variants: ProductVariantRequest[];
  images?: ProductImageRequest[];
}

export interface InventoryAdjustmentRequest {
  movementType: InventoryMovementType;
  quantityDelta: number;
  note?: string;
}
