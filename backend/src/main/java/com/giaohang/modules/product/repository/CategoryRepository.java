package com.giaohang.modules.product.repository;

import com.giaohang.modules.product.entity.Category;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface CategoryRepository extends JpaRepository<Category, UUID> {

    boolean existsBySlug(String slug);

    boolean existsBySlugAndIdNot(String slug, UUID id);

    boolean existsByParentId(UUID parentId);

    Optional<Category> findBySlug(String slug);

    List<Category> findAllByOrderBySortOrderAscNameAsc();

    List<Category> findAllByActiveTrueOrderBySortOrderAscNameAsc();
}
