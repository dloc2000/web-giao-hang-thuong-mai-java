# Feature Spec: Customer Support — Chat Real-time & Ticket (`support`)

> **Phụ trách:** Lộc (Chức năng 6: Hỗ trợ khách hàng)  
> **Module Backend:** `backend/src/main/java/com/giaohang/modules/support/`  
> **Trạng thái:** `Implemented`

## 1. Mục tiêu
Cho phép khách hàng chat real-time với CSKH (`ADMIN`) qua WebSocket/STOMP, lưu toàn bộ lịch sử hội thoại trong PostgreSQL và quản lý ticket/khiếu nại cơ bản gắn với đơn hàng.

## 2. Actors & Phân quyền
| Role | Quyền hạn |
|------|-----------|
| `CUSTOMER` | Mở/dùng **1 hội thoại `OPEN` duy nhất** của mình, gửi/nhận tin real-time, tạo & xem ticket gắn với đơn hàng của mình |
| `ADMIN` (CSKH) | Xem tất cả hội thoại & ticket, trả lời real-time, đóng hội thoại, cập nhật trạng thái & ghi chú xử lý ticket |

## 3. Data Model
- `chat_conversations` (`BaseEntity`): `customer_id`, `assigned_admin_id` (nullable), `status` (`OPEN`/`CLOSED`), `last_message_at`, `last_message_preview`
- `chat_messages` (`BaseEntity`): `conversation_id`, `sender_id`, `content` (`TEXT`), `read` (`BOOLEAN`)
- `support_tickets` (`BaseEntity`): `ticket_code` (`TK-YYYYMMDD-XXXXXX`), `order_id`, `customer_id`, `subject`, `description`, `priority` (`LOW`/`MEDIUM`/`HIGH`), `status` (`OPEN`/`IN_PROGRESS`/`RESOLVED`/`CLOSED`), `admin_note`, `resolved_at`

## 4. API & WebSocket Endpoints
### WebSocket (STOMP)
- Handshake endpoint: `/ws` (native WebSocket, xác thực JWT tại STOMP `CONNECT` header `Authorization: Bearer <token>`)
- Send destination: `/app/chat.send` (`{ conversationId, content }`)
- Subscribe:
  - `/topic/conversations/{conversationId}` (chỉ chủ hội thoại hoặc `ADMIN`)
  - `/topic/admin/conversations` (chỉ `ADMIN`)

### REST — Chat (`/api/v1/chat`)
| Method | Path | Auth | Mô tả |
|--------|------|------|-------|
| `POST` | `/api/v1/chat/conversations` | Bearer | Lấy hội thoại `OPEN` hiện tại hoặc tạo mới |
| `GET` | `/api/v1/chat/conversations` | `ADMIN` | Danh sách tất cả hội thoại (mới nhất lên đầu) |
| `GET` | `/api/v1/chat/conversations/{id}/messages` | Owner / `ADMIN` | Lịch sử tin nhắn (phân trang) |
| `POST` | `/api/v1/chat/conversations/{id}/messages` | Owner / `ADMIN` | Gửi tin nhắn (REST fallback + broadcast WS) |
| `PATCH` | `/api/v1/chat/conversations/{id}/close` | `ADMIN` | Đóng hội thoại |

### REST — Ticket (`/api/v1/tickets`)
| Method | Path | Auth | Mô tả |
|--------|------|------|-------|
| `POST` | `/api/v1/tickets` | Bearer | Tạo ticket gắn với `orderId` của chính mình |
| `GET` | `/api/v1/tickets/me` | Bearer | Danh sách ticket của tôi |
| `GET` | `/api/v1/tickets` | `ADMIN` | Tất cả ticket (lọc theo `status`) |
| `PATCH` | `/api/v1/tickets/{id}` | `ADMIN` | Cập nhật `status` & `adminNote` |
