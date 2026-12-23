# Tổng hợp chức năng – Web giao hàng

**Công nghệ sử dụng:** Java 25 · Spring Boot 4.2 · Maven · Hibernate

## 1. Tổng quan phân công theo thành viên

| Thành viên | Chức năng phụ trách |
|---|---|
| **Dương** | User & phân quyền (đăng nhập, phân quyền) · Vận chuyển (trạng thái, shipper) |
| **Lộc** | Sản phẩm & giỏ hàng (CRUD, tồn kho) · Hỗ trợ khách hàng (chat real-time, ticket) |
| **Hiếu** | Thanh toán (COD, online, đối soát, hoàn tiền) · Thông báo (email, push noti) |

## 2. Bảng phân rã chức năng chi tiết

### 2.1. User & phân quyền — phụ trách: Dương
- Đăng ký / đăng nhập (JWT), quên mật khẩu
- Đổi mật khẩu tại trang bảo mật hồ sơ bằng OTP gửi email (OTP 6 số, hiệu lực 5 phút, tối đa 5 lần nhập sai)
- Phân quyền theo role: CUSTOMER / ADMIN-SHOP / SHIPPER
- Quản lý hồ sơ cá nhân (profile)
- Sổ địa chỉ giao hàng (thêm / sửa / xóa, đặt mặc định)

### 2.2. Sản phẩm & giỏ hàng — phụ trách: Lộc
- CRUD sản phẩm, danh mục sản phẩm
- Quản lý tồn kho (số lượng, trừ kho khi đặt hàng)
- Giỏ hàng: thêm / xóa / sửa số lượng
- Checkout: tạo đơn hàng từ giỏ hàng (trạng thái `PENDING`)

### 2.3. Vận chuyển / giao vận — phụ trách: Dương
- Quản lý trạng thái đơn hàng (state machine: `PENDING` → `PROCESSING` → `SHIPPING` → `DELIVERED`, nhánh `CANCELLED` / `ON_HOLD` / `RETURNED`)
- Gán shipper cho đơn (tự động hoặc admin gán tay)
- Tính phí vận chuyển
- Tra cứu đơn hàng theo mã (public tracking)
- Lịch sử giao hàng của shipper

### 2.4. Thanh toán — phụ trách: Hiếu
- Thanh toán COD
- Thanh toán online (tích hợp cổng thanh toán)
- Đối soát tiền COD cho shipper
- Hoàn tiền khi hủy / hoàn hàng

### 2.5. Thông báo — phụ trách: Hiếu
- Email / SMS khi đơn đổi trạng thái
- Push notification nội bộ cho admin / shipper
- Cấu hình bật / tắt loại thông báo cho user

### 2.6. Hỗ trợ khách hàng (chat real-time) — phụ trách: Lộc
- Chat real-time giữa khách và CSKH (WebSocket)
- Lưu lịch sử hội thoại
- Quản lý ticket / khiếu nại cơ bản (gắn với đơn hàng)

## 3. Bảng tổng hợp (dạng phẳng, tiện tra cứu)

| # | Chức năng chính | Hạng mục con cần thực thi | Dev phụ trách |
|---|---|---|---|
| 1 | User & phân quyền | Đăng ký / đăng nhập (JWT), quên và đổi mật khẩu bằng OTP email | Dương |
| 1 | User & phân quyền | Phân quyền theo role: CUSTOMER / ADMIN-SHOP / SHIPPER | Dương |
| 1 | User & phân quyền | Quản lý hồ sơ cá nhân (profile) | Dương |
| 1 | User & phân quyền | Sổ địa chỉ giao hàng (thêm / sửa / xóa, đặt mặc định) | Dương |
| 2 | Sản phẩm & giỏ hàng | CRUD sản phẩm, danh mục sản phẩm | Lộc |
| 2 | Sản phẩm & giỏ hàng | Quản lý tồn kho (số lượng, trừ kho khi đặt hàng) | Lộc |
| 2 | Sản phẩm & giỏ hàng | Giỏ hàng: thêm / xóa / sửa số lượng | Lộc |
| 2 | Sản phẩm & giỏ hàng | Checkout: tạo đơn hàng từ giỏ hàng (trạng thái PENDING) | Lộc |
| 3 | Vận chuyển / giao vận | Quản lý trạng thái đơn hàng (state machine) | Dương |
| 3 | Vận chuyển / giao vận | Gán shipper cho đơn (tự động hoặc admin gán tay) | Dương |
| 3 | Vận chuyển / giao vận | Tính phí vận chuyển | Dương |
| 3 | Vận chuyển / giao vận | Tra cứu đơn hàng theo mã (public tracking) | Dương |
| 3 | Vận chuyển / giao vận | Lịch sử giao hàng của shipper | Dương |
| 4 | Thanh toán | Thanh toán COD | Hiếu |
| 4 | Thanh toán | Thanh toán online (tích hợp cổng thanh toán) | Hiếu |
| 4 | Thanh toán | Đối soát tiền COD cho shipper | Hiếu |
| 4 | Thanh toán | Hoàn tiền khi hủy / hoàn hàng | Hiếu |
| 5 | Thông báo | Email / SMS khi đơn đổi trạng thái | Hiếu |
| 5 | Thông báo | Push notification nội bộ cho admin / shipper | Hiếu |
| 5 | Thông báo | Cấu hình bật / tắt loại thông báo cho user | Hiếu |
| 6 | Hỗ trợ khách hàng (chat real-time) | Chat real-time giữa khách và CSKH (WebSocket) | Lộc |
| 6 | Hỗ trợ khách hàng (chat real-time) | Lưu lịch sử hội thoại | Lộc |
| 6 | Hỗ trợ khách hàng (chat real-time) | Quản lý ticket / khiếu nại cơ bản (gắn với đơn hàng) | Lộc |
