# Feature Spec: Authentication (`auth`)

> **Module Backend:** `backend/src/main/java/com/giaohang/modules/auth/`  
> **Security Hạ tầng:** `backend/src/main/java/com/giaohang/security/`  
> **Trạng thái:** `Implemented`

## 1. Mục tiêu
Cung cấp cơ chế xác thực bằng opaque server-side session cho đăng ký, đăng nhập, làm mới và đăng xuất.

## 2. Actors & Phân quyền
- Tất cả endpoint `/api/v1/auth/**` đều **public** (`permitAll()` trong `SecurityConfig`).
- Tài khoản đăng ký mặc định nhận role `CUSTOMER`.

## 3. API Endpoints

| Method | Path | Auth | Status | Mô tả |
|--------|------|------|--------|-------|
| `POST` | `/api/v1/auth/register` | Public | `201` | Đăng ký tài khoản mới và trả về cặp token |
| `POST` | `/api/v1/auth/login` | Public | `200` | Đăng nhập bằng email & mật khẩu |
| `POST` | `/api/v1/auth/refresh` | Cookie session + CSRF | `200` | Xoay opaque session cookie hiện tại |
| `POST` | `/api/v1/auth/logout` | Cookie session + CSRF | `200` | Thu hồi session hiện tại và xóa cookies |

### Request DTOs & Validation
- `RegisterRequest`:
  - `fullName`: `@NotBlank`, `@Size(max = 100)`
  - `email`: `@NotBlank`, `@Email`, `@Size(max = 150)`
  - `password`: `@NotBlank`, `@Size(min = 8, max = 100)`
  - `phone`: optional, `@Size(max = 20)`
- `LoginRequest`:
  - `email`: `@NotBlank`, `@Email`
  - `password`: `@NotBlank`
### Response và cookies
- JSON trả `UserResponse`; không trả JWT hoặc session ID.
- `GH_SESSION`: opaque 256-bit ID trong cookie `HttpOnly`, `Secure` theo cấu hình.
- `XSRF-TOKEN`: token CSRF đọc được bởi frontend; API yêu cầu gửi lại trong `X-XSRF-TOKEN` với request thay đổi dữ liệu.
- Server chỉ lưu SHA-256 hash của session ID và CSRF token trong `auth_sessions`.

## 4. Business Rules & Error Codes
- Email luôn được `trim()` và chuẩn hóa chữ thường (`toLowerCase()`).
- Mật khẩu băm bằng `BCryptPasswordEncoder`.
- Session ID ngẫu nhiên được lưu dưới dạng hash ở server và thu hồi được.
- Endpoint `/refresh` xoay session ID; không nhận refresh token trong JSON.
- Mã lỗi:
  - `EMAIL_ALREADY_EXISTS` (`409`) — email đã tồn tại khi đăng ký.
  - `INVALID_CREDENTIALS` (`401`) — sai email/mật khẩu khi đăng nhập.
  - `INVALID_TOKEN` (`401`) — session hết hạn hoặc không hợp lệ.
  - `VALIDATION_ERROR` (`400`) — dữ liệu đầu vào vi phạm `@Valid`.

## 5. Tích hợp Frontend

- Login/register đặt opaque session ID vào cookie `HttpOnly`; response JSON chỉ trả `UserResponse`, không trả JWT hoặc session ID.
- Backend lưu session có thể thu hồi, ánh xạ tới user và expiry; refresh xoay session/credential, logout thu hồi session.
- Các API protected xác thực session từ cookie. Frontend dùng `credentials: "include"`, bỏ token từ `localStorage` và lấy profile hiện tại qua `/users/me`.
- Cookie auth cần CSRF protection, CORS credentials allowlist, cookie `Secure` trên production và `SameSite` được cấu hình theo topology frontend/backend.
- Cập nhật WebSocket handshake/CONNECT để xác thực theo session cookie; không tiếp tục yêu cầu JWT trong header từ client.
- Khi triển khai client mới, xóa các key legacy `giaohang_access_token`, `giaohang_refresh_token`, `giaohang_user`.

Frontend chỉ lưu user ID trong `localStorage` để khôi phục trạng thái UI; profile được tải lại từ `/users/me`. Session cookie là credential duy nhất của browser.
