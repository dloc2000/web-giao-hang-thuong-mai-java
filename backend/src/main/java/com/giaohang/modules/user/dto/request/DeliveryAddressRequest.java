package com.giaohang.modules.user.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record DeliveryAddressRequest(
        @Size(max = 50) String label,
        @NotBlank @Size(max = 100) String recipientName,
        @NotBlank @Size(max = 20) String recipientPhone,
        @NotBlank @Size(max = 100) String province,
        @NotBlank @Size(max = 100) String ward,
        @NotBlank @Size(max = 255) String streetAddress,
        boolean defaultAddress
) {}
