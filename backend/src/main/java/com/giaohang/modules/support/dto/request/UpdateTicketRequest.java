package com.giaohang.modules.support.dto.request;

import com.giaohang.modules.support.entity.TicketStatus;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record UpdateTicketRequest(
        @NotNull(message = "Trạng thái không được để trống")
        TicketStatus status,

        @Size(max = 1000, message = "Ghi chú xử lý tối đa 1000 ký tự")
        String adminNote
) {
}
