package com.giaohang.modules.shipping.dto.request;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.util.List;

public record ShippingFeeRequest(
        @NotBlank(message = "Tỉnh/Thành phố người nhận không được để trống")
        @Size(max = 100, message = "Tên Tỉnh/Thành phố tối đa 100 ký tự")
        String province,

        @NotBlank(message = "Quận/Huyện người nhận không được để trống")
        @Size(max = 100, message = "Tên Quận/Huyện tối đa 100 ký tự")
        String district,

        @Size(max = 100, message = "Tên Phường/Xã tối đa 100 ký tự")
        String ward,

        @Size(max = 255, message = "Địa chỉ chi tiết tối đa 255 ký tự")
        String address,

        @Min(value = 1, message = "Trọng lượng phải lớn hơn 0 (gram)")
        Integer weightGrams,

        @DecimalMin(value = "0.0", message = "Giá trị đơn hàng không được âm")
        BigDecimal value,

        @Pattern(regexp = "^(road|fly)?$", message = "Phương thức vận chuyển chỉ hỗ trợ 'road' hoặc 'fly'")
        String transport,

        @Pattern(regexp = "^(xteam|none)?$", message = "Tùy chọn giao hàng chỉ hỗ trợ 'xteam' hoặc 'none'")
        String deliverOption,

        List<Integer> tags,

        // Tùy chọn override địa chỉ kho lấy hàng (mặc định dùng cấu hình app.ghtk.pick-*)
        String pickProvince,
        String pickDistrict,
        String pickWard,
        String pickAddress
) {
}
