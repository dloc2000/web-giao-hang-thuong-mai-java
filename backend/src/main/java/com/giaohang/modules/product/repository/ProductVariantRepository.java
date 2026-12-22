package com.giaohang.modules.product.repository;

import com.giaohang.modules.product.entity.ProductVariant;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.Optional;
import java.util.UUID;

public interface ProductVariantRepository extends JpaRepository<ProductVariant, UUID> {

    boolean existsBySku(String sku);

    boolean existsBySkuAndIdNot(String sku, UUID id);

    Optional<ProductVariant> findBySku(String sku);

    @Query("""
            SELECT COALESCE(SUM(v.stockQuantity), 0)
            FROM ProductVariant v
            WHERE v.product.deletedAt IS NULL
            """)
    long sumTotalStockOfActiveProducts();

    @Query("""
            SELECT COUNT(v)
            FROM ProductVariant v
            WHERE v.product.deletedAt IS NULL
              AND v.active = true
              AND (v.stockQuantity - v.reservedQuantity) <= :threshold
            """)
    long countLowStockVariants(int threshold);
}
