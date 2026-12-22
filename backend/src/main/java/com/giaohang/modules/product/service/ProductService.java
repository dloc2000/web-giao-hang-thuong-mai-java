package com.giaohang.modules.product.service;

import com.giaohang.common.dto.PageResponse;
import com.giaohang.common.exception.AppException;
import com.giaohang.common.exception.ErrorCode;
import com.giaohang.modules.product.dto.request.InventoryAdjustmentRequest;
import com.giaohang.modules.product.dto.request.ProductImageRequest;
import com.giaohang.modules.product.dto.request.ProductRequest;
import com.giaohang.modules.product.dto.request.ProductVariantRequest;
import com.giaohang.modules.product.dto.response.InventoryMovementResponse;
import com.giaohang.modules.product.dto.response.ProductResponse;
import com.giaohang.modules.product.dto.response.ProductSummaryResponse;
import com.giaohang.modules.product.dto.response.ProductVariantResponse;
import com.giaohang.modules.product.entity.Category;
import com.giaohang.modules.product.entity.InventoryMovement;
import com.giaohang.modules.product.entity.InventoryMovementType;
import com.giaohang.modules.product.entity.Product;
import com.giaohang.modules.product.entity.ProductImage;
import com.giaohang.modules.product.entity.ProductStatus;
import com.giaohang.modules.product.entity.ProductVariant;
import com.giaohang.modules.product.repository.CategoryRepository;
import com.giaohang.modules.product.repository.InventoryMovementRepository;
import com.giaohang.modules.product.repository.ProductRepository;
import com.giaohang.modules.product.repository.ProductVariantRepository;
import com.giaohang.modules.user.entity.User;
import com.giaohang.modules.user.repository.UserRepository;
import jakarta.persistence.criteria.Predicate;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.ArrayList;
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
    private final CategoryRepository categoryRepository;
    private final ProductVariantRepository variantRepository;
    private final InventoryMovementRepository movementRepository;
    private final UserRepository userRepository;

    @Transactional(readOnly = true)
    public PageResponse<ProductResponse> search(
            String keyword,
            UUID categoryId,
            ProductStatus status,
            int page,
            int size,
            String sortBy,
            String sortDir
    ) {
        Sort.Direction direction = "asc".equalsIgnoreCase(sortDir) ? Sort.Direction.ASC : Sort.Direction.DESC;
        String safeSortBy = switch (sortBy != null ? sortBy : "createdAt") {
            case "name", "updatedAt", "soldCount", "ratingAvg" -> sortBy;
            default -> "createdAt";
        };
        Pageable pageable = PageRequest.of(Math.max(0, page), Math.min(Math.max(1, size), 100), Sort.by(direction, safeSortBy));

        Specification<Product> spec = (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            predicates.add(cb.isNull(root.get("deletedAt")));

            if (keyword != null && !keyword.isBlank()) {
                String pattern = "%" + keyword.trim().toLowerCase() + "%";
                Predicate byName = cb.like(cb.lower(root.get("name")), pattern);
                Predicate byBrand = cb.like(cb.lower(cb.coalesce(root.get("brand"), "")), pattern);
                Predicate bySlug = cb.like(cb.lower(root.get("slug")), pattern);
                predicates.add(cb.or(byName, byBrand, bySlug));
            }
            if (categoryId != null) {
                predicates.add(cb.equal(root.get("category").get("id"), categoryId));
            }
            if (status != null) {
                predicates.add(cb.equal(root.get("status"), status));
            }
            return cb.and(predicates.toArray(Predicate[]::new));
        };

        Page<ProductResponse> result = productRepository.findAll(spec, pageable).map(ProductResponse::from);
        return PageResponse.from(result);
    }

    @Transactional(readOnly = true)
    public ProductSummaryResponse getSummary() {
        long total = productRepository.countByDeletedAtIsNull();
        long active = productRepository.countByStatusAndDeletedAtIsNull(ProductStatus.ACTIVE);
        long draft = productRepository.countByStatusAndDeletedAtIsNull(ProductStatus.DRAFT);
        long lowStock = variantRepository.countLowStockVariants(LOW_STOCK_THRESHOLD);
        long totalStock = variantRepository.sumTotalStockOfActiveProducts();
        return new ProductSummaryResponse(total, active, draft, lowStock, totalStock);
    }

    @Transactional(readOnly = true)
    public ProductResponse findById(UUID id) {
        Product product = productRepository.findByIdAndDeletedAtIsNull(id)
                .orElseThrow(() -> new AppException(ErrorCode.PRODUCT_NOT_FOUND));
        return ProductResponse.from(product);
    }

    @Transactional
    public ProductResponse create(ProductRequest request, String actorEmail) {
        Category category = categoryRepository.findById(request.categoryId())
                .orElseThrow(() -> new AppException(ErrorCode.CATEGORY_NOT_FOUND));

        String slug = SlugUtils.toSlug(request.slug(), request.name());
        if (productRepository.existsBySlugAndDeletedAtIsNull(slug)) {
            throw new AppException(ErrorCode.PRODUCT_SLUG_EXISTS);
        }

        validateUniqueSkus(request.variants(), null);

        Product product = Product.builder()
                .category(category)
                .name(request.name().trim())
                .slug(slug)
                .shortDescription(trimToNull(request.shortDescription()))
                .description(trimToNull(request.description()))
                .brand(trimToNull(request.brand()))
                .status(request.status() != null ? request.status() : ProductStatus.DRAFT)
                .build();

        for (ProductVariantRequest variantReq : request.variants()) {
            ProductVariant variant = buildVariant(product, variantReq);
            product.getVariants().add(variant);
        }

        applyImages(product, request.images());

        Product saved = productRepository.save(product);
        UUID actorId = resolveUserId(actorEmail);

        for (ProductVariant variant : saved.getVariants()) {
            if (variant.getStockQuantity() > 0) {
                movementRepository.save(InventoryMovement.builder()
                        .variant(variant)
                        .movementType(InventoryMovementType.IMPORT)
                        .quantityDelta(variant.getStockQuantity())
                        .stockAfter(variant.getStockQuantity())
                        .referenceType("PRODUCT_CREATE")
                        .referenceId(saved.getId())
                        .note("Khởi tạo tồn kho ban đầu khi tạo sản phẩm")
                        .createdBy(actorId)
                        .build());
            }
        }

        return ProductResponse.from(saved);
    }

    @Transactional
    public ProductResponse update(UUID id, ProductRequest request, String actorEmail) {
        Product product = productRepository.findByIdAndDeletedAtIsNull(id)
                .orElseThrow(() -> new AppException(ErrorCode.PRODUCT_NOT_FOUND));

        Category category = categoryRepository.findById(request.categoryId())
                .orElseThrow(() -> new AppException(ErrorCode.CATEGORY_NOT_FOUND));

        String slug = SlugUtils.toSlug(request.slug(), request.name());
        if (productRepository.existsBySlugAndIdNotAndDeletedAtIsNull(slug, id)) {
            throw new AppException(ErrorCode.PRODUCT_SLUG_EXISTS);
        }

        Map<UUID, ProductVariant> existingById = new HashMap<>();
        for (ProductVariant existing : product.getVariants()) {
            existingById.put(existing.getId(), existing);
        }

        validateUniqueSkus(request.variants(), existingById.keySet());

        product.setCategory(category);
        product.setName(request.name().trim());
        product.setSlug(slug);
        product.setShortDescription(trimToNull(request.shortDescription()));
        product.setDescription(trimToNull(request.description()));
        product.setBrand(trimToNull(request.brand()));
        if (request.status() != null) {
            product.setStatus(request.status());
        }

        UUID actorId = resolveUserId(actorEmail);
        List<InventoryMovement> pendingMovements = new ArrayList<>();
        Set<UUID> retainedIds = new HashSet<>();

        for (ProductVariantRequest variantReq : request.variants()) {
            if (variantReq.id() != null && existingById.containsKey(variantReq.id())) {
                ProductVariant existing = existingById.get(variantReq.id());
                retainedIds.add(existing.getId());

                int oldStock = existing.getStockQuantity();
                int newStock = variantReq.stockQuantity();
                if (newStock < existing.getReservedQuantity()) {
                    throw new AppException(ErrorCode.INSUFFICIENT_STOCK);
                }

                existing.setSku(normalizeSku(variantReq.sku()));
                existing.setName(variantReq.name().trim());
                existing.setAttributes(variantReq.attributes() != null ? new LinkedHashMap<>(variantReq.attributes()) : new LinkedHashMap<>());
                existing.setPrice(variantReq.price());
                existing.setCompareAtPrice(variantReq.compareAtPrice());
                existing.setStockQuantity(newStock);
                existing.setWeightGrams(variantReq.weightGrams() != null ? variantReq.weightGrams() : 200);
                existing.setLengthCm(variantReq.lengthCm());
                existing.setWidthCm(variantReq.widthCm());
                existing.setHeightCm(variantReq.heightCm());
                existing.setActive(variantReq.active() == null || variantReq.active());

                if (newStock != oldStock) {
                    pendingMovements.add(InventoryMovement.builder()
                            .variant(existing)
                            .movementType(InventoryMovementType.ADJUSTMENT)
                            .quantityDelta(newStock - oldStock)
                            .stockAfter(newStock)
                            .referenceType("PRODUCT_UPDATE")
                            .referenceId(product.getId())
                            .note("Điều chỉnh tồn kho khi cập nhật sản phẩm")
                            .createdBy(actorId)
                            .build());
                }
            } else {
                ProductVariant created = buildVariant(product, variantReq);
                product.getVariants().add(created);
                if (created.getStockQuantity() > 0) {
                    pendingMovements.add(InventoryMovement.builder()
                            .variant(created)
                            .movementType(InventoryMovementType.IMPORT)
                            .quantityDelta(created.getStockQuantity())
                            .stockAfter(created.getStockQuantity())
                            .referenceType("PRODUCT_UPDATE")
                            .referenceId(product.getId())
                            .note("Khởi tạo tồn kho biến thể mới")
                            .createdBy(actorId)
                            .build());
                }
            }
        }

        product.getVariants().removeIf(v -> {
            if (v.getId() != null && !retainedIds.contains(v.getId())) {
                if (v.getReservedQuantity() > 0) {
                    throw new AppException(ErrorCode.INSUFFICIENT_STOCK, "Không thể xóa biến thể đang có đơn giữ chỗ");
                }
                return true;
            }
            return false;
        });

        product.getImages().clear();
        applyImages(product, request.images());

        Product saved = productRepository.save(product);
        if (!pendingMovements.isEmpty()) {
            movementRepository.saveAll(pendingMovements);
        }

        return ProductResponse.from(saved);
    }

    @Transactional
    public ProductResponse updateStatus(UUID id, ProductStatus status) {
        Product product = productRepository.findByIdAndDeletedAtIsNull(id)
                .orElseThrow(() -> new AppException(ErrorCode.PRODUCT_NOT_FOUND));
        product.setStatus(status);
        return ProductResponse.from(productRepository.save(product));
    }

    @Transactional
    public void softDelete(UUID id) {
        Product product = productRepository.findByIdAndDeletedAtIsNull(id)
                .orElseThrow(() -> new AppException(ErrorCode.PRODUCT_NOT_FOUND));
        product.setDeletedAt(Instant.now());
        product.setStatus(ProductStatus.ARCHIVED);
        productRepository.save(product);
    }

    @Transactional
    public ProductVariantResponse adjustInventory(UUID variantId, InventoryAdjustmentRequest request, String actorEmail) {
        ProductVariant variant = variantRepository.findById(variantId)
                .orElseThrow(() -> new AppException(ErrorCode.VARIANT_NOT_FOUND));

        if (request.quantityDelta() == 0) {
            throw new AppException(ErrorCode.VALIDATION_ERROR, "Số lượng thay đổi phải khác 0");
        }

        int newStock = variant.getStockQuantity() + request.quantityDelta();
        if (newStock < variant.getReservedQuantity() || newStock < 0) {
            throw new AppException(ErrorCode.INSUFFICIENT_STOCK);
        }

        variant.setStockQuantity(newStock);
        ProductVariant saved = variantRepository.save(variant);

        movementRepository.save(InventoryMovement.builder()
                .variant(saved)
                .movementType(request.movementType())
                .quantityDelta(request.quantityDelta())
                .stockAfter(newStock)
                .referenceType("MANUAL")
                .note(trimToNull(request.note()))
                .createdBy(resolveUserId(actorEmail))
                .build());

        return ProductVariantResponse.from(saved);
    }

    @Transactional(readOnly = true)
    public PageResponse<InventoryMovementResponse> getInventoryMovements(UUID variantId, int page, int size) {
        if (!variantRepository.existsById(variantId)) {
            throw new AppException(ErrorCode.VARIANT_NOT_FOUND);
        }
        Pageable pageable = PageRequest.of(Math.max(0, page), Math.min(Math.max(1, size), 50));
        Page<InventoryMovementResponse> movements = movementRepository
                .findByVariantIdOrderByCreatedAtDesc(variantId, pageable)
                .map(InventoryMovementResponse::from);
        return PageResponse.from(movements);
    }

    private ProductVariant buildVariant(Product product, ProductVariantRequest req) {
        return ProductVariant.builder()
                .product(product)
                .sku(normalizeSku(req.sku()))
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

    private void applyImages(Product product, List<ProductImageRequest> imageRequests) {
        if (imageRequests == null || imageRequests.isEmpty()) {
            return;
        }
        boolean hasPrimary = imageRequests.stream().anyMatch(i -> Boolean.TRUE.equals(i.primary()));
        for (int i = 0; i < imageRequests.size(); i++) {
            ProductImageRequest imgReq = imageRequests.get(i);
            boolean isPrimary = hasPrimary ? Boolean.TRUE.equals(imgReq.primary()) : (i == 0);
            product.getImages().add(ProductImage.builder()
                    .product(product)
                    .imageUrl(imgReq.imageUrl().trim())
                    .altText(trimToNull(imgReq.altText()))
                    .primary(isPrimary)
                    .sortOrder(imgReq.sortOrder() != null ? imgReq.sortOrder() : i)
                    .build());
        }
    }

    private void validateUniqueSkus(List<ProductVariantRequest> variants, Set<UUID> ownedVariantIds) {
        Set<String> seenInPayload = new HashSet<>();
        for (ProductVariantRequest variantReq : variants) {
            String sku = normalizeSku(variantReq.sku());
            if (!seenInPayload.add(sku)) {
                throw new AppException(ErrorCode.VARIANT_SKU_EXISTS, "Mã SKU bị trùng trong danh sách biến thể: " + sku);
            }
            boolean existsInDb = (variantReq.id() != null && ownedVariantIds != null && ownedVariantIds.contains(variantReq.id()))
                    ? variantRepository.existsBySkuAndIdNot(sku, variantReq.id())
                    : variantRepository.existsBySku(sku);
            if (existsInDb) {
                throw new AppException(ErrorCode.VARIANT_SKU_EXISTS, "Mã SKU đã tồn tại: " + sku);
            }
        }
    }

    private String normalizeSku(String sku) {
        return sku.trim().toUpperCase();
    }

    private UUID resolveUserId(String email) {
        if (email == null || email.isBlank()) {
            return null;
        }
        return userRepository.findByEmail(email.toLowerCase())
                .map(User::getId)
                .orElse(null);
    }

    private String trimToNull(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
