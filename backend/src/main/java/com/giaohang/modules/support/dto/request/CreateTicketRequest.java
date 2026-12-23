package com.giaohang.modules.support.dto.request;

import com.giaohang.modules.support.entity.TicketPriority;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.UUID;

public record CreateTicketRequest(
        @NotNull(message = "Mã đơn hàng không được để trống")
        UUID orderId,

        @NotBlank(message = "Tiêu đề không được để trống")
        @Size(max = 200, message = "Tiêu đề tối đa 200 ký tự")
        String subject,

        @NotBlank(message = "Mô tả chi tiết không được để trống")
        @Size(max = 2000, message = "Mô tả tối đa 2000 ký tự")
        String description,

        TicketPriority priority
) {
}
