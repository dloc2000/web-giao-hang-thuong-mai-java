# Feature Spec: Notification Email (`notification`)

> **Module Backend:** `backend/src/main/java/com/giaohang/modules/notification/`  
> **Trạng thái:** `Implemented`

## 1. Mục tiêu
Gửi email SMTP bất đồng bộ cho 2 use case cốt lõi bằng **Spring Events + `@TransactionalEventListener(phase = AFTER_COMMIT)` + `@Async`**:
1. **Đặt hàng thành công** (`OrderCreatedEvent`) → gửi email xác nhận cho khách hàng.
2. **Ticket / khiếu nại** (`TicketCreatedEvent`, `TicketUpdatedEvent`) → gửi email báo cho CSKH/ADMIN khi có ticket mới, và gửi email thông báo cho khách hàng khi ticket được cập nhật trạng thái/ghi chú xử lý.

## 2. Cơ chế hoạt động
- `OrderService.checkout(...)` và `TicketService.create/updateTicket(...)` chỉ gọi `ApplicationEventPublisher.publishEvent(...)` với Java `record` chứa dữ liệu phẳng (không truyền JPA entity để tránh `LazyInitializationException`).
- `NotificationEventListener` lắng nghe bằng `@Async("mailTaskExecutor")` + `@TransactionalEventListener(phase = AFTER_COMMIT)`:
  - Nếu DB transaction rollback → **không gửi email**.
  - Nếu DB transaction commit thành công → chạy gửi SMTP ở thread pool riêng `mail-async-*`, HTTP response trả về ngay.
- `MAIL_ENABLED=false` (mặc định dev): log nội dung email thay vì kết nối SMTP thật để chạy local không bị lỗi.

## 3. Biến môi trường SMTP
- `MAIL_ENABLED` (`false` / `true`)
- `MAIL_HOST` (mặc định `smtp.gmail.com`)
- `MAIL_PORT` (mặc định `587`)
- `MAIL_USERNAME`, `MAIL_PASSWORD` (dùng **App Password** nếu là Gmail)
- `MAIL_FROM` (`no-reply@giaohang.vn`)
- `MAIL_ADMIN_EMAIL` (`admin@giaohang.vn`)
