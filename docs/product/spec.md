# Feature Spec: Product Management (`product`)

> **Module Backend:** `backend/src/main/java/com/giaohang/modules/product/`  
> **SQL Schema:** `backend/src/main/resources/db/schema/01_product_tables.sql`  
> **Trạng thái:** `In Progress`

## 1. Mục tiêu
Quản lý toàn bộ vòng đời danh mục, sản phẩm, biến thể (SKU), hình ảnh và biến động tồn kho cho hệ thống web giao hàng thương mại điện tử. Thiết kế đảm bảo lưu đầy đủ trọng lượng/kích thước trên từng biến thể để phục vụ tính phí giao hàng và Optimistic Locking để tránh bán vượt tồn kho.

## 2. Actors & Phân quyền
| Role | Quyền hạn |
|------|-----------|
| `PUBLIC` / `CUSTOMER` / `SHIPPER` | Xem danh sách & chi tiết danh mục (`GET /api/v1/categories/**`), xem danh sách & chi tiết sản phẩm (`GET /api/v1/products/**`) |
| `ADMIN` | Toàn quyền CRUD danh mục, sản phẩm, biến thể, hình ảnh, đổi trạng thái sản phẩm và điều chỉnh tồn kho (`POST/PUT/PATCH/DELETE`) |

## 3. Data Model (5 bảng PostgreSQL)
Tất cả bảng kế thừa `BaseEntity` (`id` UUID, `created_at` `timestamptz`, `updated_at` `timestamptz`):

1. **`categories`**: Danh mục sản phẩm (hỗ trợ đa cấp qua `parent_id`, `slug` UNIQUE, `sort_order`, `active`).
2. **`products`**: Sản phẩm chính (`category_id` FK, `name`, `slug` UNIQUE, `short_description`, `description`, `brand`, `status` (`DRAFT`, `ACTIVE`, `INACTIVE`, `ARCHIVED`), `rating_avg`, `rating_count`, `sold_count`, `deleted_at` soft delete).
3. **`product_variants`**: Biến thể/SKU (`product_id` FK, `sku` UNIQUE, `name`, `attributes` JSONB, `price`, `compare_at_price`, `stock_quantity`, `reserved_quantity`, `weight_grams`, `length_cm`, `width_cm`, `height_cm`, `active`, `version` Optimistic Lock).
4. **`product_images`**: Hình ảnh sản phẩm/biến thể (`product_id` FK, `variant_id` FK nullable, `image_url`, `alt_text`, `is_primary`, `sort_order`).
5. **`inventory_movements`**: Lịch sử biến động kho (`variant_id` FK, `movement_type` (`IMPORT`, `RESERVE`, `RELEASE`, `DEDUCT`, `RETURN`, `ADJUSTMENT`), `quantity_delta`, `stock_after`, `reference_type`, `reference_id`, `note`, `created_by`).

## 4. API Endpoints

### Categories
| Method | Path | Auth | Status | Mô tả |
|--------|------|------|--------|-------|
| `GET` | `/api/v1/categories` | Public | `200` | Danh sách danh mục (lọc tùy chọn `activeOnly`) |
| `GET` | `/api/v1/categories/{id}` | Public | `200` | Chi tiết danh mục |
| `POST` | `/api/v1/categories` | `ADMIN` | `201` | Tạo danh mục mới |
| `PUT` | `/api/v1/categories/{id}` | `ADMIN` | `200` | Cập nhật danh mục |
| `DELETE` | `/api/v1/categories/{id}` | `ADMIN` | `200` | Xóa danh mục (chặn nếu đang có sản phẩm hoặc danh mục con) |

### Products & Inventory
| Method | Path | Auth | Status | Mô tả |
|--------|------|------|--------|-------|
| `GET` | `/api/v1/products` | Public | `200` | Danh sách sản phẩm phân trang (`PageResponse`), lọc `keyword`, `categoryId`, `status`, sắp xếp |
| `GET` | `/api/v1/products/summary` | Public | `200` | Thống kê nhanh cho dashboard quản lý (tổng sản phẩm, đang bán, sắp hết hàng, tổng tồn kho) |
| `GET` | `/api/v1/products/{id}` | Public | `200` | Chi tiết sản phẩm kèm toàn bộ `variants` và `images` |
| `POST` | `/api/v1/products` | `ADMIN` | `201` | Tạo sản phẩm kèm danh sách biến thể & hình ảnh |
| `PUT` | `/api/v1/products/{id}` | `ADMIN` | `200` | Cập nhật thông tin sản phẩm, đồng bộ biến thể & hình ảnh |
| `PATCH` | `/api/v1/products/{id}/status` | `ADMIN` | `200` | Cập nhật nhanh trạng thái sản phẩm |
| `DELETE` | `/api/v1/products/{id}` | `ADMIN` | `200` | Xóa mềm sản phẩm (`deleted_at = now()`) |
| `POST` | `/api/v1/products/variants/{variantId}/inventory` | `ADMIN` | `200` | Nhập/xuất/điều chỉnh tồn kho và ghi `inventory_movements` |
| `GET` | `/api/v1/products/variants/{variantId}/inventory-movements` | `ADMIN` | `200` | Lịch sử biến động tồn kho của biến thể |

## 5. Business Rules & Error Codes
- `slug` của danh mục/sản phẩm tự động chuẩn hóa chữ thường (nếu không truyền sẽ tự sinh từ `name`).
- Mỗi sản phẩm khi tạo/cập nhật phải có tối thiểu 1 biến thể (`@NotEmpty`).
- `sku` là duy nhất toàn hệ thống và được chuẩn hóa `trim().toUpperCase()`.
- Khi tạo sản phẩm có `stockQuantity > 0`, hệ thống tự động ghi nhận một bản ghi `IMPORT` vào `inventory_movements`.
- Không cho phép điều chỉnh tồn kho làm `stockQuantity < reservedQuantity` hoặc âm.
- Mã lỗi sử dụng:
  - `CATEGORY_NOT_FOUND` (`404`), `CATEGORY_SLUG_EXISTS` (`409`), `CATEGORY_IN_USE` (`409`)
  - `PRODUCT_NOT_FOUND` (`404`), `PRODUCT_SLUG_EXISTS` (`409`)
  - `VARIANT_NOT_FOUND` (`404`), `VARIANT_SKU_EXISTS` (`409`), `INSUFFICIENT_STOCK` (`409`)

## 6. Ghi chú tích hợp Frontend (Next.js)
- Types đặt tại `frontend/src/types/product.ts` và API client tại `frontend/src/lib/product-api.ts`.
- Giao diện quản lý đặt tại `frontend/src/app/products/page.tsx` (trang chủ `/` redirect hoặc hiển thị trực tiếp workspace quản lý sản phẩm).
