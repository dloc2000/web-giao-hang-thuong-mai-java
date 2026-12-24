package com.giaohang.modules.user.dto.response;

import com.giaohang.modules.user.entity.DeliveryAddress;

import java.time.Instant;
import java.util.UUID;

public record DeliveryAddressResponse(
        UUID id,
        String label,
        String recipientName,
        String recipientPhone,
        String province,
        String ward,
        String streetAddress,
        boolean defaultAddress,
        Instant createdAt,
        Instant updatedAt
) {
    public static DeliveryAddressResponse from(DeliveryAddress address) {
        return new DeliveryAddressResponse(address.getId(), address.getLabel(), address.getRecipientName(),
                address.getRecipientPhone(), address.getProvince(), address.getWard(),
                address.getStreetAddress(), address.isDefaultAddress(), address.getCreatedAt(), address.getUpdatedAt());
    }
}
