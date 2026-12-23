# Tài liệu đặc tả chức năng (Feature Specs)

Thư mục này chứa spec theo từng chức năng của dự án để **dev và AI agent** tra cứu trước khi thiết kế, code hoặc sửa đổi module tương ứng.

## Quy ước tổ chức

Mỗi chức năng là một thư mục con trong `docs/`:

```text
docs/
├── README.md              # Danh mục & hướng dẫn tra cứu (file này)
├── _template/
│   └── spec.md            # Mẫu spec chuẩn cho chức năng mới
├── auth/
│   └── spec.md            # Đăng ký, đăng nhập, refresh token (JWT)
└── user/
    └── spec.md            # Quản lý thông tin người dùng hiện tại
```

## Quy tắc dành cho AI Agent
1. Trước khi thêm/sửa một chức năng, **đọc `docs/<feature>/spec.md`** trước.
2. Khi thay đổi API, DTO, entity hoặc business rule của một chức năng, **cập nhật lại `spec.md` tương ứng**.
3. Khi tạo chức năng mới (ví dụ `order`, `delivery`, `product`), sao chép `docs/_template/spec.md` sang `docs/<feature>/spec.md` và điền thông tin trước khi triển khai.
4. Tên thư mục `<feature>` nên khớp với tên module trong `backend/src/main/java/com/giaohang/modules/<feature>/`.

## Danh mục chức năng hiện có

| Feature | Trạng thái | Spec | Backend module |
|---------|------------|------|----------------|
| `auth`  | Scaffolded | [auth/spec.md](./auth/spec.md) | `modules/auth` |
| `user`  | Scaffolded | [user/spec.md](./user/spec.md) | `modules/user` |
| `product` | Implemented | [product/spec.md](./product/spec.md) | `modules/product` |
| `cart` | Implemented | [cart/spec.md](./cart/spec.md) | `modules/cart` |
| `order` | Implemented | [order/spec.md](./order/spec.md) | `modules/order` |
| `shipping` | Implemented | [shipping/spec.md](./shipping/spec.md) | `modules/shipping` |
| `payment` | Implemented | [payment/spec.md](./payment/spec.md) | `modules/payment` |
| `notification` | Implemented | [notification/spec.md](./notification/spec.md) | `modules/notification` |
| `support` | Implemented | [support/spec.md](./support/spec.md) | `modules/support` |
| `notification` | Implemented | [notification/spec.md](./notification/spec.md) | `modules/notification` |
