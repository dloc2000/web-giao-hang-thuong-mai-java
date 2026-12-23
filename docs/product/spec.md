# Feature Spec: Product & Category (`product`)

> **Phụ trách:** Lộc (Chức năng 2: Sản phẩm & giỏ hàng — task CRUD sản phẩm, danh mục sản phẩm)  
> **Module Backend:** `backend/src/main/java/com/giaohang/modules/product/`  
> **Trạng thái:** `Implemented`

## 1. Mục tiêu
Cho phép khách hàng xem danh sách, tìm kiếm, lọc và xem chi tiết danh mục / sản phẩm; cho phép quản trị viên (`ADMIN`) thêm, sửa và ẩn (soft delete) danh mục và sản phẩm.

## 2. Actors & Phân quyền
| Role | Quyền hạn |
|------|-----------|
| Public (chưa đăng nhập) / `CUSTOMER` / `SHIPPER` | Xem danh sách, tìm kiếm, lọc và xem chi tiết (`GET`) các danh mục & sản phẩm đang hoạt động |
| `ADMIN` | Thêm (`POST`), cập nhật (`PUT`), xóa mềm (`DELETE`) danh mục & sản phẩm |

> **Spring Boot feature áp dụng:** Kết hợp `permitAll()` cho `HttpMethod.GET` trong `SecurityConfig` và `@PreAuthorize("hasRole('ADMIN')")` ở mức Controller method.

## 3. Data Model

### `categories` (kế thừa `BaseEntity`)
- `name` (`VARCHAR(120)`, `NOT NULL`)
- `slug` (`VARCHAR(150)`, `NOT NULL`, `UNIQUE`)
- `description` (`VARCHAR(500)`, nullable)
- `active` (`BOOLEAN`, `NOT NULL`, default `true`)

### `products` (kế thừa `BaseEntity`)
- `name` (`VARCHAR(200)`, `NOT NULL`)
- `slug` (`VARCHAR(220)`, `NOT NULL`, `UNIQUE`)
- `sku` (`VARCHAR(64)`, `NOT NULL`, `UNIQUE`)
- `description` (`TEXT`, nullable)
- `price` (`DECIMAL(15,2)`, `NOT NULL`, > 0)
- `stock_quantity` (`INTEGER`, `NOT NULL`, default `0`) — sẵn sàng cho task Quản lý tồn kho
- `image_url` (`VARCHAR(500)`, nullable)
- `active` (`BOOLEAN`, `NOT NULL`, default `true`)
- `category_id` (`UUID`, `FK -> categories.id`, `NOT NULL`, `LAZY`)
- `version` (`BIGINT`) — Optimistic Locking (`@Version`) chống tranh chấp tồn kho ở task tiếp theo

## 4. API Endpoints

### Categories (`/api/v1/categories`)
| Method | Path | Auth | Status | Mô tả |
|--------|------|------|--------|-------|
| `GET` | `/api/v1/categories` | Public | `200` | Danh sách danh mục đang active (có hỗ trợ `includeInactive` cho admin) |
| `GET` | `/api/v1/categories/{id}` | Public | `200` | Chi tiết danh mục theo `id` |
| `POST` | `/api/v1/categories` | `ADMIN` | `201` | Tạo danh mục mới |
| `PUT` | `/api/v1/categories/{id}` | `ADMIN` | `200` | Cập nhật danh mục |
| `DELETE` | `/api/v1/categories/{id}` | `ADMIN` | `200` | Xóa mềm danh mục (`active = false`) |

### Products (`/api/v1/products`)
| Method | Path | Auth | Status | Mô tả |
|--------|------|------|--------|-------|
| `GET` | `/api/v1/products` | Public | `200` | Tìm kiếm, lọc (`keyword`, `categoryId`, `minPrice`, `maxPrice`, `active`) & phân trang (`page`, `size`, `sort`) |
| `GET` | `/api/v1/products/{id}` | Public | `200` | Chi tiết sản phẩm theo `id` |
| `POST` | `/api/v1/products` | `ADMIN` | `201` | Tạo sản phẩm mới |
| `PUT` | `/api/v1/products/{id}` | `ADMIN` | `200` | Cập nhật sản phẩm |
| `DELETE` | `/api/v1/products/{id}` | `ADMIN` | `200` | Xóa mềm sản phẩm (`active = false`) |

## 5. Business Rules & Error Codes
- `slug` của category và product được tự sinh từ `name` nếu client không truyền (chuẩn hóa chữ thường, bỏ dấu tiếng Việt, thay khoảng trắng bằng `-`).
- `sku` được `trim().toUpperCase()`.
- Không hard-delete category / product để tránh hỏng dữ liệu đơn hàng về sau (chỉ set `active = false`).
- Không cho phép ẩn category nếu vẫn còn sản phẩm đang active thuộc category đó (`CATEGORY_HAS_PRODUCTS`).
- Mã lỗi:
  - `CATEGORY_NOT_FOUND` (`404`)
  - `PRODUCT_NOT_FOUND` (`404`)
  - `SLUG_ALREADY_EXISTS` (`409`)
  - `SKU_ALREADY_EXISTS` (`409`)
  - `CATEGORY_HAS_PRODUCTS` (`409`)

## 6. Tính năng Spring Boot nổi bật được luyện trong task này
- **Spring Data JPA `Specification` (`JpaSpecificationExecutor`)**: lọc động nhiều điều kiện kết hợp `Pageable`.
- **`@PreAuthorize("hasRole('ADMIN')")`**: phân quyền theo method (`@EnableMethodSecurity`).
- **`@Version` (Optimistic Locking)**: đặt sẵn trên `Product` để luyện chống race condition khi trừ kho.
- **DTO Java `record` + Bean Validation**: `@NotBlank`, `@DecimalMin`, `@Min`, `@Size`.
