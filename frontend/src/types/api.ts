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

export interface ProductResponse {
  id: string;
  name: string;
  slug: string;
  sku: string;
  description?: string | null;
  price: number;
  stockQuantity: number;
  imageUrl?: string | null;
  active: boolean;
  categoryId: string;
  categoryName: string;
  createdAt: string;
  updatedAt: string;
}

export interface ProductRequest {
  name: string;
  slug?: string;
  sku: string;
  description?: string;
  price: number;
  stockQuantity?: number;
  imageUrl?: string;
  categoryId: string;
  active?: boolean;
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

export interface CheckoutRequest {
  recipientName: string;
  recipientPhone: string;
  shippingAddress: string;
  note?: string;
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
  subtotalAmount: number;
  shippingFee: number;
  totalAmount: number;
  recipientName: string;
  recipientPhone: string;
  shippingAddress: string;
  note?: string | null;
  items: OrderItemResponse[];
  createdAt: string;
  updatedAt: string;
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
