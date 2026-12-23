# Feature Spec: Notifications (Firebase FCM + In-App + Email + Preferences)

> **Module Backend:** `backend/src/main/java/com/giaohang/modules/notification/`  
> **Trạng thái:** `Implemented`

## 1. Mục tiêu
Hệ thống thông báo đa kênh cho Web Giao Hàng Thương Mại:
- **Firebase Cloud Messaging (FCM)**: Đẩy thông báo tới trình duyệt/thiết bị của `CUSTOMER`, `ADMIN`, `SHIPPER`.
- **Thông báo nội bộ**: Tự động báo `ADMIN` khi có đơn/thanh toán mới, báo `SHIPPER` khi đơn sẵn sàng/đang giao, và hỗ trợ `ADMIN` gửi broadcast nội bộ theo vai trò.
- **Email SMTP**: Gửi email HTML cho khách khi tạo đơn, thanh toán thành công hoặc đơn hàng đổi trạng thái.
- **Email bất đồng bộ cho Ticket / CSKH** (`Spring Events` + `@TransactionalEventListener(phase = AFTER_COMMIT)` + `@Async("mailTaskExecutor")`):
  - `TicketCreatedEvent` → gửi email báo cho CSKH/ADMIN (`MAIL_ADMIN_EMAIL`) khi có ticket mới.
  - `TicketUpdatedEvent` → gửi email thông báo cho khách hàng khi ticket được cập nhật trạng thái/ghi chú xử lý.
  - Khi DB transaction rollback → không gửi email.
- **Cài đặt bật/tắt**: Mỗi user tự cấu hình bật/tắt theo kênh (`push`, `email`, `inApp`) và nhóm sự kiện (`orderUpdates`, `paymentUpdates`, `promotion`).

## 2. Data Model
- `user_device_tokens`: lưu `fcm_token`, `platform`, `device_name`, `active`.
- `notifications`: lưu hộp thư thông báo in-app (`type`, `title`, `body`, `link_url`, `is_read`, `push_status`, `email_sent`).
- `notification_preferences`: cấu hình bật/tắt 1-1 theo `user_id`.

## 3. API Endpoints
| Method | Path | Auth | Mô tả |
|--------|------|------|-------|
| `GET` | `/api/v1/notifications` | Bearer | Danh sách thông báo của user hiện tại |
| `GET` | `/api/v1/notifications/unread-count` | Bearer | Đếm số thông báo chưa đọc |
| `PATCH` | `/api/v1/notifications/{id}/read` | Bearer | Đánh dấu đã đọc 1 thông báo |
| `PATCH` | `/api/v1/notifications/read-all` | Bearer | Đánh dấu tất cả đã đọc |
| `GET` | `/api/v1/notifications/preferences` | Bearer | Lấy cài đặt bật/tắt thông báo |
| `PUT` | `/api/v1/notifications/preferences` | Bearer | Cập nhật cài đặt bật/tắt thông báo |
| `POST` | `/api/v1/notifications/devices` | Bearer | Đăng ký `fcmToken` thiết bị |
| `DELETE` | `/api/v1/notifications/devices` | Bearer | Hủy đăng ký `fcmToken` |
| `POST` | `/api/v1/notifications/internal/broadcast` | `ADMIN` | Gửi thông báo nội bộ theo vai trò (`ADMIN`/`SHIPPER`) |

## 4. Biến môi trường SMTP
- `MAIL_ENABLED` (`false` / `true` — mặc định dev chỉ log thay vì gửi SMTP thật)
- `MAIL_HOST` (mặc định `smtp.gmail.com`)
- `MAIL_PORT` (mặc định `587`)
- `MAIL_USERNAME`, `MAIL_PASSWORD` (dùng **App Password** nếu là Gmail)
- `MAIL_FROM` (`no-reply@giaohang.vn`)
- `MAIL_ADMIN_EMAIL` (`admin@giaohang.vn`)
