# Feature Spec: Cart (`cart`)

> **Phụ trách:** Lộc (Chức năng 2: Sản phẩm & giỏ hàng — task Giỏ hàng: thêm / xóa / sửa số lượng)  
> **Module Backend:** `backend/src/main/java/com/giaohang/modules/cart/`  
> **Trạng thái:** `Implemented`

## 1. Mục tiêu
Cho phép người dùng đã đăng nhập xem giỏ hàng, thêm sản phẩm vào giỏ, cập nhật số lượng, xóa từng dòng hoặc xóa toàn bộ giỏ hàng.

## 2. Actors & Phân quyền
| Role | Quyền hạn |
|------|-----------|
| Public (chưa đăng nhập) | Không truy cập (`401 Unauthorized`) |
| `CUSTOMER` / `SHIPPER` / `ADMIN` | Toàn quyền thao tác trên **giỏ hàng của chính mình** (lọc theo `user_id` từ JWT `Authentication`) |

## 3. Data Model

### `carts` (kế thừa `BaseEntity`)
- `user_id` (`UUID`, `FK -> users.id`, `NOT NULL`, `UNIQUE`) — mỗi user có tối đa 1 giỏ hàng (`@OneToOne`)

### `cart_items` (kế thừa `BaseEntity`)
- `cart_id` (`UUID`, `FK -> carts.id`, `NOT NULL`)
- `product_id` (`UUID`, `FK -> products.id`, `NOT NULL`)
- `quantity` (`INTEGER`, `NOT NULL`, >= 1)
- Unique constraint: `uk_cart_product(cart_id, product_id)` — không trùng dòng cho cùng 1 sản phẩm

## 4. API Endpoints (`/api/v1/cart`)
| Method | Path | Auth | Status | Mô tả |
|--------|------|------|--------|-------|
| `GET` | `/api/v1/cart` | Bearer | `200` | Lấy giỏ hàng hiện tại của user |
| `POST` | `/api/v1/cart/items` | Bearer | `201` | Thêm sản phẩm vào giỏ (cộng dồn nếu đã có) |
| `PATCH` | `/api/v1/cart/items/{itemId}` | Bearer | `200` | Cập nhật số lượng 1 dòng trong giỏ |
| `DELETE` | `/api/v1/cart/items/{itemId}` | Bearer | `200` | Xóa 1 sản phẩm khỏi giỏ |
| `DELETE` | `/api/v1/cart` | Bearer | `200` | Xóa toàn bộ sản phẩm trong giỏ |

## 5. Business Rules & Error Codes
- `quantity` phải >= 1 (validate bằng `@NotNull` + `@Min(1)`).
- Chỉ cho phép thêm/cập nhật sản phẩm đang hoạt động (`PRODUCT_INACTIVE` — `400`).
- Tổng số lượng trong giỏ của 1 sản phẩm không được vượt `stockQuantity` hiện có (`INSUFFICIENT_STOCK` — `409`).
- Mọi thao tác sửa/xóa dòng đều kiểm tra quyền sở hữu `itemId` + `cart.user.id` (`CART_ITEM_NOT_FOUND` — `404`).
- `lineTotal = unitPrice * quantity`, `totalItems` là tổng số lượng sản phẩm, `totalAmount` là tổng tiền tạm tính (tính động từ giá hiện tại của `Product`).
- Chưa trừ kho ở bước giỏ hàng — việc trừ kho thực hiện trong transaction khi **Checkout** (task tiếp theo).

## 6. Ghi chú Spring Boot / JPA áp dụng
- `@OneToOne`, `@OneToMany(cascade = ALL, orphanRemoval = true)`, `@ManyToOne(fetch = LAZY)`.
- `@EntityGraph(attributePaths = {"items", "items.product"})` để tránh lỗi N+1 query.
- Ownership check ngay ở tầng Repository (`findByIdAndCartUserId`) để chống IDOR.
- `@Transactional(readOnly = true)` cho đọc và `@Transactional` cho ghi.
- Spring Security JWT + inject `Authentication` vào Controller.
