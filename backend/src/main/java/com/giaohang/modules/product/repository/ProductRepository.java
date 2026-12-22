package com.giaohang.modules.product.repository;

import com.giaohang.modules.product.entity.Product;
import com.giaohang.modules.product.entity.ProductStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

import java.util.Optional;
import java.util.UUID;

public interface ProductRepository extends JpaRepository<Product, UUID>, JpaSpecificationExecutor<Product> {

    boolean existsBySlugAndDeletedAtIsNull(String slug);

    boolean existsBySlugAndIdNotAndDeletedAtIsNull(String slug, UUID id);

    boolean existsByCategoryIdAndDeletedAtIsNull(UUID categoryId);

    Optional<Product> findByIdAndDeletedAtIsNull(UUID id);

    long countByDeletedAtIsNull();

    long countByStatusAndDeletedAtIsNull(ProductStatus status);
}
