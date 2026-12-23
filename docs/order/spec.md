# Feature Spec: Order & Checkout (`order`)

> **Phụ trách:** Lộc (Chức năng 2: Sản phẩm & giỏ hàng — task Quản lý tồn kho & Checkout tạo đơn `PENDING`)  
> **Module Backend:** `backend/src/main/java/com/giaohang/modules/order/`  
> **Trạng thái:** `Implemented`

## 1. Mục tiêu
Cho phép khách hàng đặt hàng (checkout) từ giỏ hàng hiện tại: hệ thống kiểm tra sản phẩm còn mở bán, kiểm tra & trừ tồn kho trong 1 transaction (có Optimistic Locking `@Version`), chụp lại snapshot giá/tên/SKU, tạo đơn hàng trạng thái `PENDING` và làm trống giỏ hàng.

## 2. Actors & Phân quyền
| Role | Quyền hạn |
|------|-----------|
| `ADMIN` | Điều chỉnh tồn kho sản phẩm qua `PATCH /api/v1/products/{id}/stock` |
| `CUSTOMER` / `SHIPPER` / `ADMIN` | Checkout tạo đơn từ giỏ hàng của mình & xem danh sách / chi tiết đơn hàng của chính mình |

## 3. Data Model

### `orders` (kế thừa `BaseEntity`)
- `order_code` (`VARCHAR(32)`, `NOT NULL`, `UNIQUE`, ví dụ `ORD-20261222-A1B2C3`)
- `user_id` (`UUID`, `FK -> users.id`, `NOT NULL`)
- `status` (`VARCHAR(20)`, `NOT NULL`, default `PENDING`)
  - Enum `OrderStatus`: `PENDING`, `PROCESSING`, `SHIPPING`, `DELIVERED`, `CANCELLED`, `ON_HOLD`, `RETURNED`
- `subtotal_amount` (`DECIMAL(15,2)`, `NOT NULL`)
- `shipping_fee` (`DECIMAL(15,2)`, `NOT NULL`, default `0`) — sẵn sàng cho module Vận chuyển của Dương
- `total_amount` (`DECIMAL(15,2)`, `NOT NULL`)
- `recipient_name` (`VARCHAR(120)`, `NOT NULL`)
- `recipient_phone` (`VARCHAR(20)`, `NOT NULL`)
- `shipping_address` (`VARCHAR(500)`, `NOT NULL`)
- `note` (`VARCHAR(500)`, nullable)

### `order_items` (kế thừa `BaseEntity`)
- `order_id` (`UUID`, `FK -> orders.id`, `NOT NULL`)
- `product_id` (`UUID`, `FK -> products.id`, `NOT NULL`)
- `product_name` (`VARCHAR(200)`, `NOT NULL`) — snapshot tại thời điểm đặt hàng
- `product_sku` (`VARCHAR(64)`, `NOT NULL`) — snapshot
- `unit_price` (`DECIMAL(15,2)`, `NOT NULL`) — snapshot
- `quantity` (`INTEGER`, `NOT NULL`)
- `line_total` (`DECIMAL(15,2)`, `NOT NULL`)

## 4. API Endpoints
| Method | Path | Auth | Status | Mô tả |
|--------|------|------|--------|-------|
| `PATCH` | `/api/v1/products/{id}/stock` | `ADMIN` | `200` | Cộng/trừ tồn kho sản phẩm (`delta`, `reason`) |
| `POST` | `/api/v1/orders/checkout` | Bearer | `201` | Tạo đơn `PENDING` từ giỏ hàng, trừ kho & xóa giỏ |
| `GET` | `/api/v1/orders/me` | Bearer | `200` | Lịch sử đơn hàng của user hiện tại (phân trang) |
| `GET` | `/api/v1/orders/me/{orderId}` | Bearer | `200` | Chi tiết 1 đơn hàng của user hiện tại |

## 5. Business Rules & Error Codes
- Toàn bộ checkout chạy trong 1 `@Transactional`: nếu bất kỳ sản phẩm nào không đủ tồn kho hoặc bị ẩn thì rollback toàn bộ.
- Chống bán vượt tồn kho (overselling) khi 2 request checkout cùng lúc bằng `@Version` Optimistic Locking trên `Product`, bắt `ObjectOptimisticLockingFailureException` trong `GlobalExceptionHandler` → `409 STOCK_CONFLICT`.
- Mã lỗi bổ sung: `CART_EMPTY` (`400`), `STOCK_CONFLICT` (`409`), `ORDER_NOT_FOUND` (`404`).
