# Feature Spec: Shipping & GHTK Fee Integration (`shipping`)

> **Module Backend:** `backend/src/main/java/com/giaohang/modules/shipping/`  
> **Đối tác vận chuyển:** Giao Hàng Tiết Kiệm (GHTK) — `https://api.ghtk.vn/#c-u-h-nh-chung`  
> **Trạng thái:** `Done`

## 1. Mục tiêu
Tích hợp trực tiếp API tính phí vận chuyển của **GHTK (`GET /services/shipment/fee`)** để:
- Ước tính cước vận chuyển chính xác theo địa chỉ kho lấy hàng, địa chỉ người nhận (Tỉnh/Thành, Quận/Huyện, Phường/Xã), tổng khối lượng (`weight` tính bằng gram), giá trị khai giá (`value`) và phương thức vận chuyển (`road` / `fly`).
- Tự động tính phí giao hàng cho giỏ hàng hiện tại của khách và chốt chính xác `shipping_fee` vào đơn hàng khi checkout.

## 2. Cấu hình môi trường (`.env` / `application.yml`)
- `GHTK_BASE_URL`: mặc định `https://services.giaohangtietkiem.vn`
- `GHTK_API_TOKEN`: API Token lấy từ trang khách hàng GHTK (gửi qua header `Token`)
- `GHTK_CLIENT_SOURCE`: Mã shop/đối tác (tùy chọn, gửi qua header `X-Client-Source` nếu được cấu hình)
- `GHTK_PICK_PROVINCE`, `GHTK_PICK_DISTRICT`, `GHTK_PICK_WARD`, `GHTK_PICK_ADDRESS`: Địa chỉ kho lấy hàng mặc định của shop
- `GHTK_DEFAULT_TRANSPORT`: `road` (đường bộ) hoặc `fly` (đường bay)

## 3. API Endpoints

| Method | Path | Auth | Status | Mô tả |
|--------|------|------|--------|-------|
| `POST` | `/api/v1/shipping/fee` | Public | `200` | Tính phí giao hàng GHTK theo địa chỉ, trọng lượng, giá trị |
| `POST` | `/api/v1/shipping/fee/cart` | Bearer | `200` | Tự động tính tổng trọng lượng + giá trị giỏ hàng hiện tại và gọi GHTK tính phí |

### Response DTO (`ApiResponse<ShippingFeeResponse>`)
- `carrier`: `"GHTK"`
- `deliverable`: `boolean` (`fee.delivery` từ GHTK)
- `totalFee`: Tổng cước thực thu (VNĐ, tương ứng `fee.fee` đã gồm cước cơ bản + bảo hiểm + phụ phí)
- `shipFeeOnly`: Cước vận chuyển cơ bản (`fee.ship_fee_only`)
- `insuranceFee`: Phí bảo hiểm khai giá (`fee.insurance_fee`)
- `extraFees`: Danh sách phụ phí (VD: phụ phí xăng dầu, hàng dễ vỡ...) từ `fee.extFees`
- `areaName`, `deliveryType`, `transport`, `weightGrams`, `pickupLocation`, `deliveryLocation`

## 4. Business Rules & Error Codes
- Khi gọi `POST /api/v1/orders/checkout` có kèm `province` & `district`, `OrderService` tự động tính tổng trọng lượng giỏ hàng và gọi `GhtkShippingService.calculateFee(...)` để lưu đúng `shipping_fee` vào đơn hàng.
- Nếu `fee.delivery == false` → trả `SHIPPING_UNAVAILABLE` (`400`).
- Nếu lỗi mạng/timeout hoặc GHTK trả `success == false` → trả `SHIPPING_FEE_ERROR` (`502`).

## 5. Ghi chú tích hợp Frontend (Next.js)
- Types tại `frontend/src/types/api.ts` (`ShippingFeeRequest`, `ShippingFeeResponse`).
- API helper tại `frontend/src/lib/shipping-api.ts`.
- Tích hợp trực tiếp tại trang Checkout `frontend/src/app/checkout/CheckoutView.tsx`.
