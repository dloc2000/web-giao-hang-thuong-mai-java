# Feature Spec: Online Payment & VietQR (`payment` — payOS)

> **Module Backend:** `backend/src/main/java/com/giaohang/modules/payment/`  
> **Cổng thanh toán:** payOS API v2 (`https://api-merchant.payos.vn`)  
> **Trạng thái:** `Implemented`

## 1. Mục tiêu
Tích hợp thanh toán chuyển khoản ngân hàng qua mã **VietQR (payOS)** cho đơn hàng thương mại điện tử:
- Tạo link thanh toán và chuỗi `qrCode` VietQR trực tiếp từ đơn hàng.
- Xác nhận thanh toán tự động qua Webhook (HMAC-SHA256) và đồng bộ trạng thái chủ động qua `GET /v2/payment-requests/{orderCode}`.

## 2. Data Model
- Mở rộng `orders`: thêm `payment_method` (`COD`, `PAYOS`) và `payment_status` (`UNPAID`, `PENDING`, `PAID`, `CANCELLED`, `EXPIRED`, `FAILED`).
- **`payments`**: lưu `order_id`, `provider`, `payos_order_code` (BIGINT UNIQUE), `payment_link_id`, `amount`, `status`, `description`, `checkout_url`, `qr_code`, `bin`, `account_number`, `account_name`, `provider_reference`, `expires_at`, `paid_at`.
- **`payment_webhook_logs`**: lưu toàn bộ payload và kết quả xác thực chữ ký webhook từ payOS.

## 3. API Endpoints
| Method | Path | Auth | Mô tả |
|--------|------|------|-------|
| `POST` | `/api/v1/payments/payos/create` | Bearer | Tạo link thanh toán & chuỗi VietQR `qrCode` cho đơn hàng |
| `GET` | `/api/v1/payments/orders/{orderId}` | Bearer | Lấy thông tin thanh toán & tự đồng bộ trạng thái realtime từ payOS |
| `POST` | `/api/v1/payments/orders/{orderId}/cancel` | Bearer | Hủy link thanh toán payOS đang chờ |
| `POST` | `/api/v1/payments/payos/webhook` | Public | Nhận webhook từ payOS (xác thực chữ ký HMAC-SHA256) |
