package com.giaohang.modules.product.service;

import com.giaohang.common.dto.PageResponse;
import com.giaohang.common.exception.AppException;
import com.giaohang.common.exception.ErrorCode;
import com.giaohang.common.util.SlugUtils;
import com.giaohang.modules.product.dto.request.AdjustStockRequest;
import com.giaohang.modules.product.dto.request.ProductImageRequest;
import com.giaohang.modules.product.dto.request.ProductRequest;
import com.giaohang.modules.product.dto.request.ProductVariantRequest;
import com.giaohang.modules.product.dto.response.InventoryMovementResponse;
import com.giaohang.modules.product.dto.response.ProductResponse;
import com.giaohang.modules.product.dto.response.ProductSummaryResponse;
import com.giaohang.modules.product.entity.Category;
import com.giaohang.modules.product.entity.InventoryMovement;
import com.giaohang.modules.product.entity.InventoryMovementType;
import com.giaohang.modules.product.entity.Product;
import com.giaohang.modules.product.entity.ProductImage;
import com.giaohang.modules.product.entity.ProductVariant;
import com.giaohang.modules.product.repository.InventoryMovementRepository;
import com.giaohang.modules.product.repository.ProductRepository;
import com.giaohang.modules.product.repository.ProductSpecification;
import com.giaohang.modules.product.repository.ProductVariantRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class ProductService {

    private static final int LOW_STOCK_THRESHOLD = 10;

    private final ProductRepository productRepository;
    private final CategoryService categoryService;
    private final ProductVariantRepository variantRepository;
    private final InventoryMovementRepository movementRepository;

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
    public ProductSummaryResponse getSummary() {
        long total = productRepository.count();
        long active = productRepository.countByActiveTrue();
        long inactive = productRepository.countByActiveFalse();
        long lowStock = productRepository.countLowStockActiveProducts(LOW_STOCK_THRESHOLD);
        long totalStock = productRepository.sumActiveProductStock();
        return new ProductSummaryResponse(total, active, inactive, lowStock, totalStock);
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

        validateVariantSkus(request.variants(), null);

        Category category = categoryService.findEntityById(request.categoryId());
        Product product = Product.builder()
                .name(request.name().trim())
                .slug(slug)
                .sku(sku)
                .brand(trimToNull(request.brand()))
                .shortDescription(trimToNull(request.shortDescription()))
                .description(trimToNull(request.description()))
                .price(request.price())
                .stockQuantity(request.stockQuantity() != null ? request.stockQuantity() : 0)
                .weightGrams(request.weightGrams() != null ? request.weightGrams() : 200)
                .imageUrl(trimToNull(request.imageUrl()))
                .active(request.active() == null || request.active())
                .category(category)
                .build();

        if (request.variants() != null && !request.variants().isEmpty()) {
            for (ProductVariantRequest vReq : request.variants()) {
                product.getVariants().add(buildVariant(product, vReq));
            }
            syncProductTotalsFromVariants(product);
        }

        applyImages(product, request.images());

        Product saved = productRepository.save(product);

        if (movementRepository != null) {
            if (!saved.getVariants().isEmpty()) {
                for (ProductVariant variant : saved.getVariants()) {
                    if (variant.getStockQuantity() > 0) {
                        recordMovement(saved, variant, InventoryMovementType.IMPORT,
                                variant.getStockQuantity(), variant.getStockQuantity(),
                                "PRODUCT_CREATE", saved.getId(), "Khởi tạo tồn kho biến thể");
                    }
                }
            } else if (saved.getStockQuantity() != null && saved.getStockQuantity() > 0) {
                recordMovement(saved, null, InventoryMovementType.IMPORT,
                        saved.getStockQuantity(), saved.getStockQuantity(),
                        "PRODUCT_CREATE", saved.getId(), "Khởi tạo tồn kho sản phẩm");
            }
        }

        return ProductResponse.from(saved);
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

        Map<UUID, ProductVariant> existingVariants = new HashMap<>();
        if (product.getVariants() != null) {
            for (ProductVariant v : product.getVariants()) {
                existingVariants.put(v.getId(), v);
            }
        }

        validateVariantSkus(request.variants(), existingVariants.keySet());

        Category category = categoryService.findEntityById(request.categoryId());
        product.setName(request.name().trim());
        product.setSlug(slug);
        product.setSku(sku);
        product.setBrand(trimToNull(request.brand()));
        product.setShortDescription(trimToNull(request.shortDescription()));
        product.setDescription(trimToNull(request.description()));
        product.setPrice(request.price());
        if (request.stockQuantity() != null) {
            product.setStockQuantity(request.stockQuantity());
        }
        if (request.weightGrams() != null) {
            product.setWeightGrams(request.weightGrams());
        }
        product.setImageUrl(trimToNull(request.imageUrl()));
        if (request.active() != null) {
            product.setActive(request.active());
        }
        product.setCategory(category);

        if (request.variants() != null) {
            Set<UUID> retainedIds = new HashSet<>();
            for (ProductVariantRequest vReq : request.variants()) {
                if (vReq.id() != null && existingVariants.containsKey(vReq.id())) {
                    ProductVariant existing = existingVariants.get(vReq.id());
                    retainedIds.add(existing.getId());
                    existing.setSku(vReq.sku().trim().toUpperCase());
                    existing.setName(vReq.name().trim());
                    existing.setAttributes(vReq.attributes() != null ? new LinkedHashMap<>(vReq.attributes()) : new LinkedHashMap<>());
                    existing.setPrice(vReq.price());
                    existing.setCompareAtPrice(vReq.compareAtPrice());
                    existing.setStockQuantity(vReq.stockQuantity());
                    existing.setWeightGrams(vReq.weightGrams() != null ? vReq.weightGrams() : 200);
                    existing.setLengthCm(vReq.lengthCm());
                    existing.setWidthCm(vReq.widthCm());
                    existing.setHeightCm(vReq.heightCm());
                    existing.setActive(vReq.active() == null || vReq.active());
                } else {
                    product.getVariants().add(buildVariant(product, vReq));
                }
            }
            product.getVariants().removeIf(v -> v.getId() != null && !retainedIds.contains(v.getId()));
            if (!product.getVariants().isEmpty()) {
                syncProductTotalsFromVariants(product);
            }
        }

        if (request.images() != null) {
            product.getImages().clear();
            applyImages(product, request.images());
        }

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
        Product saved = productRepository.save(product);

        if (movementRepository != null) {
            InventoryMovementType type = request.delta() > 0
                    ? InventoryMovementType.IMPORT
                    : InventoryMovementType.ADJUSTMENT;
            recordMovement(saved, null, type, request.delta(), updatedStock,
                    "MANUAL", saved.getId(), trimToNull(request.reason()));
        }

        return ProductResponse.from(saved);
    }

    @Transactional
    public ProductResponse adjustVariantStock(UUID variantId, AdjustStockRequest request) {
        ProductVariant variant = variantRepository.findById(variantId)
                .orElseThrow(() -> new AppException(ErrorCode.VARIANT_NOT_FOUND));

        int updatedStock = variant.getStockQuantity() + request.delta();
        if (updatedStock < variant.getReservedQuantity() || updatedStock < 0) {
            throw new AppException(
                    ErrorCode.INSUFFICIENT_STOCK,
                    "Tồn kho biến thể " + variant.getSku() + " không đủ để điều chỉnh"
            );
        }

        variant.setStockQuantity(updatedStock);
        Product product = variant.getProduct();
        syncProductTotalsFromVariants(product);
        Product saved = productRepository.save(product);

        if (movementRepository != null) {
            InventoryMovementType type = request.delta() > 0
                    ? InventoryMovementType.IMPORT
                    : InventoryMovementType.ADJUSTMENT;
            recordMovement(saved, variant, type, request.delta(), updatedStock,
                    "MANUAL", saved.getId(), trimToNull(request.reason()));
        }

        return ProductResponse.from(saved);
    }

    @Transactional(readOnly = true)
    public PageResponse<InventoryMovementResponse> getInventoryMovements(UUID productId, int page, int size) {
        findEntityById(productId);
        Pageable pageable = PageRequest.of(Math.max(0, page), Math.min(Math.max(1, size), 50));
        Page<InventoryMovementResponse> result = movementRepository
                .findByProductIdOrderByCreatedAtDesc(productId, pageable)
                .map(InventoryMovementResponse::from);
        return PageResponse.from(result);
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

        if (movementRepository != null) {
            recordMovement(product, null, InventoryMovementType.DEDUCT,
                    -quantity, remaining, "ORDER", null, "Trừ kho khi đặt đơn hàng");
        }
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

    private ProductVariant buildVariant(Product product, ProductVariantRequest req) {
        return ProductVariant.builder()
                .product(product)
                .sku(req.sku().trim().toUpperCase())
                .name(req.name().trim())
                .attributes(req.attributes() != null ? new LinkedHashMap<>(req.attributes()) : new LinkedHashMap<>())
                .price(req.price())
                .compareAtPrice(req.compareAtPrice())
                .stockQuantity(req.stockQuantity())
                .reservedQuantity(0)
                .weightGrams(req.weightGrams() != null ? req.weightGrams() : 200)
                .lengthCm(req.lengthCm())
                .widthCm(req.widthCm())
                .heightCm(req.heightCm())
                .active(req.active() == null || req.active())
                .build();
    }

    private void syncProductTotalsFromVariants(Product product) {
        int totalStock = product.getVariants().stream()
                .filter(ProductVariant::isActive)
                .mapToInt(ProductVariant::getStockQuantity)
                .sum();
        product.setStockQuantity(totalStock);

        product.getVariants().stream()
                .filter(ProductVariant::isActive)
                .map(ProductVariant::getPrice)
                .min(BigDecimal::compareTo)
                .ifPresent(product::setPrice);
    }

    private void applyImages(Product product, List<ProductImageRequest> imageRequests) {
        if (imageRequests == null || imageRequests.isEmpty()) {
            return;
        }
        boolean hasPrimary = imageRequests.stream().anyMatch(i -> Boolean.TRUE.equals(i.primary()));
        String primaryUrl = null;
        for (int i = 0; i < imageRequests.size(); i++) {
            ProductImageRequest imgReq = imageRequests.get(i);
            boolean isPrimary = hasPrimary ? Boolean.TRUE.equals(imgReq.primary()) : (i == 0);
            String url = imgReq.imageUrl().trim();
            if (isPrimary) {
                primaryUrl = url;
            }
            product.getImages().add(ProductImage.builder()
                    .product(product)
                    .imageUrl(url)
                    .altText(trimToNull(imgReq.altText()))
                    .primary(isPrimary)
                    .sortOrder(imgReq.sortOrder() != null ? imgReq.sortOrder() : i)
                    .build());
        }
        if ((product.getImageUrl() == null || product.getImageUrl().isBlank()) && primaryUrl != null) {
            product.setImageUrl(primaryUrl);
        }
    }

    private void validateVariantSkus(List<ProductVariantRequest> variants, Set<UUID> ownedIds) {
        if (variants == null || variants.isEmpty() || variantRepository == null) {
            return;
        }
        Set<String> seen = new HashSet<>();
        for (ProductVariantRequest vReq : variants) {
            String normalizedSku = vReq.sku().trim().toUpperCase();
            if (!seen.add(normalizedSku)) {
                throw new AppException(ErrorCode.SKU_ALREADY_EXISTS, "Mã SKU biến thể bị trùng: " + normalizedSku);
            }
            boolean exists = (vReq.id() != null && ownedIds != null && ownedIds.contains(vReq.id()))
                    ? variantRepository.existsBySkuAndIdNot(normalizedSku, vReq.id())
                    : variantRepository.existsBySku(normalizedSku);
            if (exists) {
                throw new AppException(ErrorCode.SKU_ALREADY_EXISTS, "Mã SKU biến thể đã tồn tại: " + normalizedSku);
            }
        }
    }

    private void recordMovement(
            Product product,
            ProductVariant variant,
            InventoryMovementType type,
            int delta,
            int stockAfter,
            String refType,
            UUID refId,
            String note
    ) {
        movementRepository.save(InventoryMovement.builder()
                .product(product)
                .variant(variant)
                .movementType(type)
                .quantityDelta(delta)
                .stockAfter(stockAfter)
                .referenceType(refType)
                .referenceId(refId)
                .note(note)
                .build());
    }

    private String resolveSlug(String requestedSlug, String name) {
        String raw = (requestedSlug != null && !requestedSlug.isBlank()) ? requestedSlug : name;
        return SlugUtils.toSlug(raw);
    }

    private String trimToNull(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
