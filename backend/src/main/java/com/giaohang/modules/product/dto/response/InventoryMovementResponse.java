package com.giaohang.modules.product.dto.response;

import com.giaohang.modules.product.entity.InventoryMovement;
import com.giaohang.modules.product.entity.InventoryMovementType;

import java.time.Instant;
import java.util.UUID;

public record InventoryMovementResponse(
        UUID id,
        UUID variantId,
        String sku,
        InventoryMovementType movementType,
        int quantityDelta,
        int stockAfter,
        String referenceType,
        UUID referenceId,
        String note,
        UUID createdBy,
        Instant createdAt
) {

    public static InventoryMovementResponse from(InventoryMovement movement) {
        return new InventoryMovementResponse(
                movement.getId(),
                movement.getVariant().getId(),
                movement.getVariant().getSku(),
                movement.getMovementType(),
                movement.getQuantityDelta(),
                movement.getStockAfter(),
                movement.getReferenceType(),
                movement.getReferenceId(),
                movement.getNote(),
                movement.getCreatedBy(),
                movement.getCreatedAt()
        );
    }
}
