package com.giaohang.common.exception;

import lombok.Getter;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;

@Getter
@RequiredArgsConstructor
public enum ErrorCode {

    INTERNAL_ERROR("INTERNAL_ERROR", "Đã xảy ra lỗi hệ thống", HttpStatus.INTERNAL_SERVER_ERROR),
    VALIDATION_ERROR("VALIDATION_ERROR", "Dữ liệu đầu vào không hợp lệ", HttpStatus.BAD_REQUEST),
    RESOURCE_NOT_FOUND("RESOURCE_NOT_FOUND", "Không tìm thấy dữ liệu", HttpStatus.NOT_FOUND),

    UNAUTHORIZED("UNAUTHORIZED", "Chưa đăng nhập hoặc token không hợp lệ", HttpStatus.UNAUTHORIZED),
    FORBIDDEN("FORBIDDEN", "Bạn không có quyền thực hiện thao tác này", HttpStatus.FORBIDDEN),
    INVALID_CREDENTIALS("INVALID_CREDENTIALS", "Email hoặc mật khẩu không đúng", HttpStatus.UNAUTHORIZED),
    INVALID_TOKEN("INVALID_TOKEN", "Token không hợp lệ hoặc đã hết hạn", HttpStatus.UNAUTHORIZED),
    EMAIL_ALREADY_EXISTS("EMAIL_ALREADY_EXISTS", "Email đã được sử dụng", HttpStatus.CONFLICT),

    CATEGORY_NOT_FOUND("CATEGORY_NOT_FOUND", "Không tìm thấy danh mục sản phẩm", HttpStatus.NOT_FOUND),
    PRODUCT_NOT_FOUND("PRODUCT_NOT_FOUND", "Không tìm thấy sản phẩm", HttpStatus.NOT_FOUND),
    VARIANT_NOT_FOUND("VARIANT_NOT_FOUND", "Không tìm thấy biến thể sản phẩm", HttpStatus.NOT_FOUND),
    SLUG_ALREADY_EXISTS("SLUG_ALREADY_EXISTS", "Slug đã tồn tại", HttpStatus.CONFLICT),
    SKU_ALREADY_EXISTS("SKU_ALREADY_EXISTS", "Mã SKU đã tồn tại", HttpStatus.CONFLICT),
    CATEGORY_HAS_PRODUCTS("CATEGORY_HAS_PRODUCTS", "Danh mục đang có sản phẩm hoạt động, không thể ẩn",
            HttpStatus.CONFLICT),

    CART_ITEM_NOT_FOUND("CART_ITEM_NOT_FOUND", "Không tìm thấy sản phẩm trong giỏ hàng", HttpStatus.NOT_FOUND),
    CART_EMPTY("CART_EMPTY", "Giỏ hàng đang trống, không thể tạo đơn hàng", HttpStatus.BAD_REQUEST),
    PRODUCT_INACTIVE("PRODUCT_INACTIVE", "Sản phẩm hiện không còn mở bán", HttpStatus.BAD_REQUEST),
    INSUFFICIENT_STOCK("INSUFFICIENT_STOCK", "Số lượng vượt quá tồn kho hiện có", HttpStatus.CONFLICT),
    STOCK_CONFLICT("STOCK_CONFLICT", "Tồn kho vừa thay đổi bởi giao dịch khác, vui lòng thử lại", HttpStatus.CONFLICT),

    ORDER_NOT_FOUND("ORDER_NOT_FOUND", "Không tìm thấy đơn hàng", HttpStatus.NOT_FOUND),
    INVALID_ORDER_TRANSITION("INVALID_ORDER_TRANSITION", "Không thể chuyển sang trạng thái đơn hàng này", HttpStatus.CONFLICT),
    SHIPPER_NOT_FOUND("SHIPPER_NOT_FOUND", "Không tìm thấy shipper đang hoạt động", HttpStatus.NOT_FOUND),

    SHIPPING_FEE_ERROR("SHIPPING_FEE_ERROR", "Không thể tính phí vận chuyển từ GHTK, vui lòng thử lại",
            HttpStatus.BAD_GATEWAY),
    SHIPPING_UNAVAILABLE("SHIPPING_UNAVAILABLE", "GHTK chưa hỗ trợ giao hàng đến địa chỉ này", HttpStatus.BAD_REQUEST),

    PAYMENT_NOT_FOUND("PAYMENT_NOT_FOUND", "Không tìm thấy giao dịch thanh toán", HttpStatus.NOT_FOUND),
    PAYMENT_GATEWAY_ERROR("PAYMENT_GATEWAY_ERROR", "Không thể kết nối cổng thanh toán payOS", HttpStatus.BAD_GATEWAY),
    PAYMENT_ALREADY_PAID("PAYMENT_ALREADY_PAID", "Đơn hàng này đã được thanh toán", HttpStatus.CONFLICT),
    INVALID_WEBHOOK_SIGNATURE("INVALID_WEBHOOK_SIGNATURE", "Chữ ký webhook thanh toán không hợp lệ",
            HttpStatus.BAD_REQUEST),
    CONVERSATION_NOT_FOUND("CONVERSATION_NOT_FOUND", "Không tìm thấy cuộc hội thoại", HttpStatus.NOT_FOUND),
    CONVERSATION_CLOSED("CONVERSATION_CLOSED", "Cuộc hội thoại đã đóng", HttpStatus.BAD_REQUEST),
    TICKET_NOT_FOUND("TICKET_NOT_FOUND", "Không tìm thấy yêu cầu hỗ trợ", HttpStatus.NOT_FOUND);


    private final String code;
    private final String message;
    private final HttpStatus httpStatus;

    public String getMessage() {
        return message;
    }
}
