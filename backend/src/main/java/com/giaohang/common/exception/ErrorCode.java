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
    CATEGORY_SLUG_EXISTS("CATEGORY_SLUG_EXISTS", "Slug danh mục đã tồn tại", HttpStatus.CONFLICT),
    CATEGORY_IN_USE("CATEGORY_IN_USE", "Không thể xóa danh mục đang chứa sản phẩm hoặc danh mục con", HttpStatus.CONFLICT),
    PRODUCT_NOT_FOUND("PRODUCT_NOT_FOUND", "Không tìm thấy sản phẩm", HttpStatus.NOT_FOUND),
    PRODUCT_SLUG_EXISTS("PRODUCT_SLUG_EXISTS", "Slug sản phẩm đã tồn tại", HttpStatus.CONFLICT),
    VARIANT_NOT_FOUND("VARIANT_NOT_FOUND", "Không tìm thấy biến thể sản phẩm", HttpStatus.NOT_FOUND),
    VARIANT_SKU_EXISTS("VARIANT_SKU_EXISTS", "Mã SKU đã tồn tại trong hệ thống", HttpStatus.CONFLICT),
    INSUFFICIENT_STOCK("INSUFFICIENT_STOCK", "Số lượng tồn kho không hợp lệ hoặc nhỏ hơn số lượng đang giữ chỗ", HttpStatus.CONFLICT);

    private final String code;
    private final String message;
    private final HttpStatus httpStatus;
}
