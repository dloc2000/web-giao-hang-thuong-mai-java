# Feature Spec: User (`user`)

> **Module Backend:** `backend/src/main/java/com/giaohang/modules/user/`  
> **Trạng thái:** Hồ sơ người dùng và đổi mật khẩu qua OTP đã triển khai; các phần khác theo API bên dưới.

## 1. Mục tiêu
Quản lý thông tin người dùng, vai trò (`CUSTOMER`, `SHIPPER`, `ADMIN`) và cung cấp API lấy hồ sơ người dùng đang đăng nhập.

## 2. Actors & Phân quyền
| Role | Quyền hạn |
|------|-----------|
| `CUSTOMER` / `SHIPPER` / `ADMIN` | Gọi `GET /api/v1/users/me` để xem hồ sơ của chính mình |

## 3. Data Model (`users` table)
Kế thừa `BaseEntity` (`id` UUID, `created_at`, `updated_at`):
- `full_name` (`VARCHAR(100)`, `NOT NULL`)
- `email` (`VARCHAR(150)`, `NOT NULL`, `UNIQUE`)
- `password` (`VARCHAR(255)`, `NOT NULL`) — BCrypt hash, không bao giờ trả ra DTO
- `phone` (`VARCHAR(20)`, nullable)
- `role` (`VARCHAR(30)`, `NOT NULL`, default `CUSTOMER`) — enum `Role`
- `active` (`BOOLEAN`, `NOT NULL`, default `true`)

## 4. API Endpoints

| Method | Path | Auth | Status | Mô tả |
|--------|------|------|--------|-------|
| `GET` | `/api/v1/users/me` | Bearer | `200` | Trả về `UserResponse` của tài khoản đang đăng nhập |
| `POST` | `/api/v1/auth/forgot-password` | Public | `200` | Gửi OTP đặt lại mật khẩu tới email đã đăng ký |
| `POST` | `/api/v1/auth/reset-password` | Public | `200` | Xác minh OTP và cập nhật mật khẩu mới |

### Đổi mật khẩu bằng OTP
- Trang frontend: `/profile/security` (`PasswordChangeView`).
- Bước 1: gửi email tài khoản tới `POST /api/v1/auth/forgot-password` với `purpose: PASSWORD_RESET`.
- Bước 2: nhập OTP và mật khẩu mới; gọi `POST /api/v1/auth/reset-password` với `email`, `code`, `newPassword`.
- OTP gồm 6 chữ số, hết hạn sau 5 phút, lưu dưới dạng SHA-256 hash và bị vô hiệu sau tối đa 5 lần xác minh sai.
- Response gửi OTP không tiết lộ email có tồn tại hay không. OTP chỉ được gửi nếu email thuộc tài khoản hiện có.
- Yêu cầu SMTP cấu hình qua `spring.mail`; profile dev có thể dùng Mailpit tại `localhost:1025`.

### Response DTO (`ApiResponse<UserResponse>`)
`id`, `fullName`, `email`, `phone`, `role`, `active`, `createdAt`.

## 5. Business Rules & Error Codes
- Không trả trực tiếp Entity `User` ra Controller (luôn map sang `UserResponse`).
- Mã lỗi:
  - `UNAUTHORIZED` (`401`) — chưa gửi token hoặc token không hợp lệ.
  - `RESOURCE_NOT_FOUND` (`404`) — không tìm thấy user theo email.

## 6. Ghi chú tích hợp Frontend (Next.js)
- TypeScript interfaces: `Role`, `UserResponse` trong `frontend/src/types/api.ts`.
