package com.giaohang.modules.product.repository;

import com.giaohang.modules.product.entity.InventoryMovement;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.UUID;

public interface InventoryMovementRepository extends JpaRepository<InventoryMovement, UUID> {

    Page<InventoryMovement> findByProductIdOrderByCreatedAtDesc(UUID productId, Pageable pageable);

    Page<InventoryMovement> findByVariantIdOrderByCreatedAtDesc(UUID variantId, Pageable pageable);
}
