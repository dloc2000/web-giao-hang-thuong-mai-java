# Feature Spec: <Tên chức năng>

> **Module Backend:** `backend/src/main/java/com/giaohang/modules/<feature>/`  
> **Trạng thái:** `Draft` | `In Progress` | `Scaffolded` | `Done`

## 1. Mục tiêu
Mô tả ngắn gọn bài toán nghiệp vụ chức năng này giải quyết.

## 2. Actors & Phân quyền
| Role | Quyền hạn |
|------|-----------|
| `CUSTOMER` | ... |
| `SHIPPER` | ... |
| `ADMIN` | ... |

## 3. Data Model (Entities / Tables)
Liệt kê bảng, trường chính, ràng buộc unique/FK/index.

## 4. API Endpoints
| Method | Path | Auth | Mô tả |
|--------|------|------|-------|
| `GET` | `/api/v1/<feature>` | Bearer | ... |

### Request / Response mẫu
- Ghi rõ validation rules (`@NotBlank`, `@Size`, `@Min`, ...).
- Tất cả response bọc trong `ApiResponse<T>`.

## 5. Business Rules & Error Codes
- Quy tắc nghiệp vụ quan trọng.
- Mã lỗi trong `ErrorCode` có thể trả về.

## 6. Ghi chú tích hợp Frontend (Next.js)
- Endpoint / type tương ứng trong `frontend/src/types/api.ts`.
