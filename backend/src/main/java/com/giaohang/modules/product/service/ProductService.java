package com.giaohang.modules.product.service;

import com.giaohang.common.dto.PageResponse;
import com.giaohang.common.exception.AppException;
import com.giaohang.common.exception.ErrorCode;
import com.giaohang.common.util.SlugUtils;
import com.giaohang.modules.product.dto.request.AdjustStockRequest;
import com.giaohang.modules.product.dto.request.ProductRequest;
import com.giaohang.modules.product.dto.response.ProductResponse;
import com.giaohang.modules.product.entity.Category;
import com.giaohang.modules.product.entity.Product;
import com.giaohang.modules.product.repository.ProductRepository;
import com.giaohang.modules.product.repository.ProductSpecification;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class ProductService {

    private final ProductRepository productRepository;
    private final CategoryService categoryService;

    @Transactional(readOnly = true)
    public PageResponse<ProductResponse> search(
            String keyword,
            UUID categoryId,
            BigDecimal minPrice,
            BigDecimal maxPrice,
            Boolean active,
            Pageable pageable
    ) {
        Page<ProductResponse> page = productRepository
                .findAll(ProductSpecification.filter(keyword, categoryId, minPrice, maxPrice, active), pageable)
                .map(ProductResponse::from);
        return PageResponse.from(page);
    }

    @Transactional(readOnly = true)
    public ProductResponse getById(UUID id) {
        return ProductResponse.from(findEntityById(id));
    }

    @Transactional
    public ProductResponse create(ProductRequest request) {
        String slug = resolveSlug(request.slug(), request.name());
        String sku = request.sku().trim().toUpperCase();
        if (productRepository.existsBySlug(slug)) {
            throw new AppException(ErrorCode.SLUG_ALREADY_EXISTS);
        }
        if (productRepository.existsBySku(sku)) {
            throw new AppException(ErrorCode.SKU_ALREADY_EXISTS);
        }

        Category category = categoryService.findEntityById(request.categoryId());
        Product product = Product.builder()
                .name(request.name().trim())
                .slug(slug)
                .sku(sku)
                .description(request.description() != null ? request.description().trim() : null)
                .price(request.price())
                .stockQuantity(request.stockQuantity() != null ? request.stockQuantity() : 0)
                .imageUrl(request.imageUrl() != null ? request.imageUrl().trim() : null)
                .active(request.active() == null || request.active())
                .category(category)
                .build();
        return ProductResponse.from(productRepository.save(product));
    }

    @Transactional
    public ProductResponse update(UUID id, ProductRequest request) {
        Product product = findEntityById(id);
        String slug = resolveSlug(request.slug(), request.name());
        String sku = request.sku().trim().toUpperCase();
        if (productRepository.existsBySlugAndIdNot(slug, id)) {
            throw new AppException(ErrorCode.SLUG_ALREADY_EXISTS);
        }
        if (productRepository.existsBySkuAndIdNot(sku, id)) {
            throw new AppException(ErrorCode.SKU_ALREADY_EXISTS);
        }

        Category category = categoryService.findEntityById(request.categoryId());
        product.setName(request.name().trim());
        product.setSlug(slug);
        product.setSku(sku);
        product.setDescription(request.description() != null ? request.description().trim() : null);
        product.setPrice(request.price());
        if (request.stockQuantity() != null) {
            product.setStockQuantity(request.stockQuantity());
        }
        product.setImageUrl(request.imageUrl() != null ? request.imageUrl().trim() : null);
        if (request.active() != null) {
            product.setActive(request.active());
        }
        product.setCategory(category);
        return ProductResponse.from(productRepository.save(product));
    }

    @Transactional
    public ProductResponse adjustStock(UUID id, AdjustStockRequest request) {
        Product product = findEntityById(id);
        int updatedStock = product.getStockQuantity() + request.delta();
        if (updatedStock < 0) {
            throw new AppException(
                    ErrorCode.INSUFFICIENT_STOCK,
                    "Tồn kho không đủ để điều chỉnh (hiện còn " + product.getStockQuantity() + " sản phẩm)"
            );
        }
        product.setStockQuantity(updatedStock);
        return ProductResponse.from(productRepository.save(product));
    }

    @Transactional
    public void decreaseStock(Product product, int quantity) {
        if (quantity <= 0) {
            throw new AppException(ErrorCode.VALIDATION_ERROR, "Số lượng trừ kho phải lớn hơn 0");
        }
        int remaining = product.getStockQuantity() - quantity;
        if (remaining < 0) {
            throw new AppException(
                    ErrorCode.INSUFFICIENT_STOCK,
                    "Sản phẩm " + product.getSku() + " không đủ tồn kho (còn " + product.getStockQuantity() + ")"
            );
        }
        product.setStockQuantity(remaining);
        productRepository.save(product);
    }

    @Transactional
    public void delete(UUID id) {
        Product product = findEntityById(id);
        product.setActive(false);
        productRepository.save(product);
    }

    public Product findEntityById(UUID id) {
        return productRepository.findById(id)
                .orElseThrow(() -> new AppException(ErrorCode.PRODUCT_NOT_FOUND));
    }

    private String resolveSlug(String requestedSlug, String name) {
        String raw = (requestedSlug != null && !requestedSlug.isBlank()) ? requestedSlug : name;
        return SlugUtils.toSlug(raw);
    }
}
