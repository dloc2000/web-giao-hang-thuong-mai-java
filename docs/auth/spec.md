# Feature Spec: Authentication (`auth`)

> **Module Backend:** `backend/src/main/java/com/giaohang/modules/auth/`  
> **Security Hạ tầng:** `backend/src/main/java/com/giaohang/security/`  
> **Trạng thái:** `Scaffolded`

## 1. Mục tiêu
Cung cấp cơ chế xác thực **JWT Stateless** gồm đăng ký tài khoản, đăng nhập và làm mới access token cho hệ thống web giao hàng thương mại.

## 2. Actors & Phân quyền
- Tất cả endpoint `/api/v1/auth/**` đều **public** (`permitAll()` trong `SecurityConfig`).
- Tài khoản đăng ký mặc định nhận role `CUSTOMER`.

## 3. API Endpoints

| Method | Path | Auth | Status | Mô tả |
|--------|------|------|--------|-------|
| `POST` | `/api/v1/auth/register` | Public | `201` | Đăng ký tài khoản mới và trả về cặp token |
| `POST` | `/api/v1/auth/login` | Public | `200` | Đăng nhập bằng email & mật khẩu |
| `POST` | `/api/v1/auth/refresh` | Public | `200` | Đổi `refreshToken` hợp lệ lấy cặp token mới |

### Request DTOs & Validation
- `RegisterRequest`:
  - `fullName`: `@NotBlank`, `@Size(max = 100)`
  - `email`: `@NotBlank`, `@Email`, `@Size(max = 150)`
  - `password`: `@NotBlank`, `@Size(min = 8, max = 100)`
  - `phone`: optional, `@Size(max = 20)`
- `LoginRequest`:
  - `email`: `@NotBlank`, `@Email`
  - `password`: `@NotBlank`
- `RefreshTokenRequest`:
  - `refreshToken`: `@NotBlank`

### Response DTO (`ApiResponse<AuthResponse>`)
- `accessToken`: JWT có claim `type=ACCESS`, `roles=[...]`
- `refreshToken`: JWT có claim `type=REFRESH`
- `tokenType`: `"Bearer"`
- `expiresInMs`: thời gian sống của access token (ms)
- `user`: `UserResponse`

## 4. Business Rules & Error Codes
- Email luôn được `trim()` và chuẩn hóa chữ thường (`toLowerCase()`).
- Mật khẩu băm bằng `BCryptPasswordEncoder`.
- `JwtAuthenticationFilter` chỉ chấp nhận token có `type=ACCESS`.
- Endpoint `/refresh` chỉ chấp nhận token có `type=REFRESH`.
- Mã lỗi:
  - `EMAIL_ALREADY_EXISTS` (`409`) — email đã tồn tại khi đăng ký.
  - `INVALID_CREDENTIALS` (`401`) — sai email/mật khẩu khi đăng nhập.
  - `INVALID_TOKEN` (`401`) — refresh token hết hạn hoặc không hợp lệ.
  - `VALIDATION_ERROR` (`400`) — dữ liệu đầu vào vi phạm `@Valid`.

## 5. Ghi chú tích hợp Frontend (Next.js)
- TypeScript interface: `AuthResponse` trong `frontend/src/types/api.ts`.
- Gửi header `Authorization: Bearer <accessToken>` cho các route protected qua `apiFetch` trong `frontend/src/lib/api.ts`.
