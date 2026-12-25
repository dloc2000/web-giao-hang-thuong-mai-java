package com.giaohang.modules.product.service;

import com.giaohang.common.exception.AppException;
import com.giaohang.common.exception.ErrorCode;
import com.giaohang.common.util.SlugUtils;
import com.giaohang.modules.product.dto.request.CategoryRequest;
import com.giaohang.modules.product.dto.response.CategoryResponse;
import com.giaohang.modules.product.entity.Category;
import com.giaohang.modules.product.repository.CategoryRepository;
import com.giaohang.modules.product.repository.ProductRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class CategoryService {

    private final CategoryRepository categoryRepository;
    private final ProductRepository productRepository;

    @Transactional(readOnly = true)
    public List<CategoryResponse> getAll(boolean includeInactive) {
        List<Category> categories = includeInactive
                ? categoryRepository.findAllByOrderByUpdatedAtDescNameAsc()
                : categoryRepository.findByActiveTrueOrderByUpdatedAtDescNameAsc();
        return categories.stream().map(CategoryResponse::from).toList();
    }

    @Transactional(readOnly = true)
    public CategoryResponse getById(UUID id) {
        return CategoryResponse.from(findEntityById(id));
    }

    @Transactional
    public CategoryResponse create(CategoryRequest request) {
        String slug = resolveSlug(request.slug(), request.name());
        if (categoryRepository.existsBySlug(slug)) {
            throw new AppException(ErrorCode.SLUG_ALREADY_EXISTS);
        }

        Category category = Category.builder()
                .name(request.name().trim())
                .slug(slug)
                .description(request.description() != null ? request.description().trim() : null)
                .active(request.active() == null || request.active())
                .build();
        return CategoryResponse.from(categoryRepository.save(category));
    }

    @Transactional
    public CategoryResponse update(UUID id, CategoryRequest request) {
        Category category = findEntityById(id);
        String slug = resolveSlug(request.slug(), request.name());
        if (categoryRepository.existsBySlugAndIdNot(slug, id)) {
            throw new AppException(ErrorCode.SLUG_ALREADY_EXISTS);
        }

        category.setName(request.name().trim());
        category.setSlug(slug);
        category.setDescription(request.description() != null ? request.description().trim() : null);
        if (Boolean.FALSE.equals(request.active())
                && category.isActive()
                && productRepository.existsByCategoryIdAndActiveTrue(id)) {
            throw new AppException(ErrorCode.CATEGORY_HAS_PRODUCTS);
        }
        if (request.active() != null) {
            category.setActive(request.active());
        }
        return CategoryResponse.from(categoryRepository.save(category));
    }

    @Transactional
    public void delete(UUID id) {
        Category category = findEntityById(id);
        if (productRepository.existsByCategoryIdAndActiveTrue(id)) {
            throw new AppException(ErrorCode.CATEGORY_HAS_PRODUCTS);
        }
        category.setActive(false);
        categoryRepository.save(category);
    }

    public Category findEntityById(UUID id) {
        return categoryRepository.findById(id)
                .orElseThrow(() -> new AppException(ErrorCode.CATEGORY_NOT_FOUND));
    }

    private String resolveSlug(String requestedSlug, String name) {
        String raw = (requestedSlug != null && !requestedSlug.isBlank()) ? requestedSlug : name;
        return SlugUtils.toSlug(raw);
    }
}
