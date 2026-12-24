export interface ApiResponse<T> {
  success: boolean;
  code: string;
  message: string;
  data?: T;
  errors?: Record<string, string>;
  timestamp: string;
}

export interface PageResponse<T> {
  items: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  last: boolean;
}

export type Role = "CUSTOMER" | "SHIPPER" | "ADMIN";

export interface UserResponse {
  id: string;
  fullName: string;
  email: string;
  phone?: string | null;
  role: Role;
  active: boolean;
  createdAt: string;
}

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  tokenType: string;
  expiresInMs: number;
  user: UserResponse;
}

export interface CategoryResponse {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CategoryRequest {
  name: string;
  slug?: string;
  description?: string;
  active?: boolean;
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
  name: string;
  slug: string;
  sku: string;
  brand?: string | null;
  shortDescription?: string | null;
  description?: string | null;
  price: number;
  stockQuantity: number;
  weightGrams?: number;
  imageUrl?: string | null;
  active: boolean;
  categoryId: string;
  categoryName: string;
  variants?: ProductVariantResponse[];
  images?: ProductImageResponse[];
  createdAt: string;
  updatedAt: string;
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
  name: string;
  slug?: string;
  sku: string;
  brand?: string;
  shortDescription?: string;
  description?: string;
  price: number;
  stockQuantity?: number;
  weightGrams?: number;
  imageUrl?: string;
  categoryId: string;
  active?: boolean;
  variants?: ProductVariantRequest[];
  images?: ProductImageRequest[];
}

export interface ProductSummaryResponse {
  totalProducts: number;
  activeProducts: number;
  inactiveProducts: number;
  lowStockProducts: number;
  totalStockQuantity: number;
}

export type InventoryMovementType =
  | "IMPORT"
  | "RESERVE"
  | "RELEASE"
  | "DEDUCT"
  | "RETURN"
  | "ADJUSTMENT";

export interface InventoryMovementResponse {
  id: string;
  productId: string;
  variantId?: string | null;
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

export interface ProductQueryParams {
  keyword?: string;
  categoryId?: string;
  minPrice?: number;
  maxPrice?: number;
  active?: boolean;
  page?: number;
  size?: number;
  sort?: string;
}

export interface AdjustStockRequest {
  delta: number;
  reason?: string;
}

export interface CartItemResponse {
  id: string;
  productId: string;
  productName: string;
  productSku: string;
  imageUrl?: string | null;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
  availableStock: number;
  productActive: boolean;
}

export interface CartResponse {
  id?: string | null;
  items: CartItemResponse[];
  totalItems: number;
  totalAmount: number;
  updatedAt?: string | null;
}

export interface AddCartItemRequest {
  productId: string;
  quantity: number;
}

export interface UpdateCartItemRequest {
  quantity: number;
}

export type OrderStatus =
  | "PENDING"
  | "PROCESSING"
  | "SHIPPING"
  | "DELIVERED"
  | "CANCELLED"
  | "ON_HOLD"
  | "RETURNED";

export type PaymentMethod = "COD" | "PAYOS";

export type PaymentStatus =
  | "UNPAID"
  | "PENDING"
  | "PAID"
  | "CANCELLED"
  | "EXPIRED"
  | "FAILED";

export interface CheckoutRequest {
  recipientName: string;
  recipientPhone: string;
  shippingAddress: string;
  note?: string;
  province?: string;
  district?: string;
  ward?: string;
  transport?: "road" | "fly";
  paymentMethod?: PaymentMethod;
}

export interface PaymentResponse {
  id: string;
  orderId: string;
  orderCode: string;
  provider: PaymentMethod;
  payosOrderCode?: number | null;
  paymentLinkId?: string | null;
  amount: number;
  currency: string;
  status: PaymentStatus;
  description?: string | null;
  checkoutUrl?: string | null;
  qrCode?: string | null;
  bin?: string | null;
  accountNumber?: string | null;
  accountName?: string | null;
  expiresAt?: string | null;
  paidAt?: string | null;
  createdAt: string;
}

export interface ShippingFeeRequest {
  province: string;
  district?: string;
  ward?: string;
  address?: string;
  weightGrams?: number;
  value?: number;
  transport?: "road" | "fly";
  deliverOption?: "xteam" | "none";
}

export interface ShippingExtraFeeItem {
  type: string;
  title: string;
  amount: number;
  display: string;
}

export interface ShippingFeeResponse {
  carrier: string;
  deliverable: boolean;
  totalFee: number;
  shipFeeOnly: number;
  insuranceFee: number;
  extraFees: ShippingExtraFeeItem[];
  areaName?: string | null;
  deliveryType?: string | null;
  transport: string;
  weightGrams: number;
  pickupLocation: string;
  deliveryLocation: string;
}

export interface OrderItemResponse {
  id: string;
  productId: string;
  productName: string;
  productSku: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
}

export interface OrderResponse {
  id: string;
  orderCode: string;
  status: OrderStatus;
  paymentMethod?: PaymentMethod;
  paymentStatus?: PaymentStatus;
  subtotalAmount: number;
  shippingFee: number;
  totalAmount: number;
  recipientName: string;
  recipientPhone: string;
  shippingAddress: string;
  note?: string | null;
  userId?: string;
  userName?: string;
  userEmail?: string;
  assignedShipperId?: string | null;
  assignedShipperName?: string | null;
  assignedShipperPhone?: string | null;
  items: OrderItemResponse[];
  createdAt: string;
  updatedAt: string;
}

export type NotificationType =
  | "ORDER_CREATED"
  | "ORDER_STATUS_CHANGED"
  | "PAYMENT_SUCCEEDED"
  | "INTERNAL_ORDER_ALERT"
  | "INTERNAL_SHIPMENT_ASSIGNED"
  | "INTERNAL_BROADCAST"
  | "PROMOTION"
  | "SYSTEM";

export interface NotificationResponse {
  id: string;
  type: NotificationType;
  title: string;
  body: string;
  linkUrl?: string | null;
  referenceType?: string | null;
  referenceId?: string | null;
  read: boolean;
  readAt?: string | null;
  pushStatus: string;
  emailSent: boolean;
  createdAt: string;
}

export interface NotificationPreferenceResponse {
  pushEnabled: boolean;
  emailEnabled: boolean;
  inAppEnabled: boolean;
  orderUpdatesEnabled: boolean;
  paymentUpdatesEnabled: boolean;
  promotionEnabled: boolean;
}

export interface UpdateNotificationPreferenceRequest {
  pushEnabled?: boolean;
  emailEnabled?: boolean;
  inAppEnabled?: boolean;
  orderUpdatesEnabled?: boolean;
  paymentUpdatesEnabled?: boolean;
  promotionEnabled?: boolean;
}

export type ConversationStatus = "OPEN" | "CLOSED";
export type TicketPriority = "LOW" | "MEDIUM" | "HIGH";
export type TicketStatus = "OPEN" | "IN_PROGRESS" | "RESOLVED" | "CLOSED";

export interface ConversationResponse {
  id: string;
  customerId: string;
  customerName: string;
  customerEmail: string;
  assignedAdminId?: string | null;
  assignedAdminName?: string | null;
  status: ConversationStatus;
  lastMessageAt?: string | null;
  lastMessagePreview?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ChatMessageResponse {
  id: string;
  conversationId: string;
  senderId: string;
  senderName: string;
  senderRole: Role;
  content: string;
  read: boolean;
  createdAt: string;
}

export interface CreateTicketRequest {
  orderId: string;
  subject: string;
  description: string;
  priority?: TicketPriority;
}

export interface UpdateTicketRequest {
  status: TicketStatus;
  adminNote?: string;
}

export interface TicketResponse {
  id: string;
  ticketCode: string;
  orderId: string;
  orderCode: string;
  customerId: string;
  customerName: string;
  customerEmail: string;
  subject: string;
  description: string;
  priority: TicketPriority;
  status: TicketStatus;
  adminNote?: string | null;
  resolvedAt?: string | null;
  createdAt: string;
  updatedAt: string;
}
