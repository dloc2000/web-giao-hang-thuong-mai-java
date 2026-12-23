package com.giaohang.modules.product.controller;

import com.giaohang.common.dto.ApiResponse;
import com.giaohang.common.dto.PageResponse;
import com.giaohang.modules.product.dto.request.AdjustStockRequest;
import com.giaohang.modules.product.dto.request.ProductRequest;
import com.giaohang.modules.product.dto.response.InventoryMovementResponse;
import com.giaohang.modules.product.dto.response.ProductResponse;
import com.giaohang.modules.product.dto.response.ProductSummaryResponse;
import com.giaohang.modules.product.service.ProductService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.math.BigDecimal;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/products")
@RequiredArgsConstructor
public class ProductController {

    private final ProductService productService;

    @GetMapping
    public ApiResponse<PageResponse<ProductResponse>> search(
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) UUID categoryId,
            @RequestParam(required = false) BigDecimal minPrice,
            @RequestParam(required = false) BigDecimal maxPrice,
            @RequestParam(required = false) Boolean active,
            @PageableDefault(size = 20, sort = "createdAt", direction = Sort.Direction.DESC) Pageable pageable,
            Authentication authentication
    ) {
        Boolean effectiveActive = isAdmin(authentication) ? active : Boolean.TRUE;
        return ApiResponse.ok(productService.search(keyword, categoryId, minPrice, maxPrice, effectiveActive, pageable));
    }

    @GetMapping("/summary")
    public ApiResponse<ProductSummaryResponse> getSummary() {
        return ApiResponse.ok(productService.getSummary());
    }

    @GetMapping("/{id}")
    public ApiResponse<ProductResponse> getById(@PathVariable UUID id) {
        return ApiResponse.ok(productService.getById(id));
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<ProductResponse>> create(@Valid @RequestBody ProductRequest request) {
        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Tạo sản phẩm thành công", productService.create(request)));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ApiResponse<ProductResponse> update(
            @PathVariable UUID id,
            @Valid @RequestBody ProductRequest request
    ) {
        return ApiResponse.ok("Cập nhật sản phẩm thành công", productService.update(id, request));
    }

    @PatchMapping("/{id}/stock")
    @PreAuthorize("hasRole('ADMIN')")
    public ApiResponse<ProductResponse> adjustStock(
            @PathVariable UUID id,
            @Valid @RequestBody AdjustStockRequest request
    ) {
        return ApiResponse.ok("Cập nhật tồn kho thành công", productService.adjustStock(id, request));
    }

    @PatchMapping("/variants/{variantId}/stock")
    @PreAuthorize("hasRole('ADMIN')")
    public ApiResponse<ProductResponse> adjustVariantStock(
            @PathVariable UUID variantId,
            @Valid @RequestBody AdjustStockRequest request
    ) {
        return ApiResponse.ok("Cập nhật tồn kho biến thể thành công", productService.adjustVariantStock(variantId, request));
    }

    @GetMapping("/{id}/inventory-movements")
    @PreAuthorize("hasRole('ADMIN')")
    public ApiResponse<PageResponse<InventoryMovementResponse>> getInventoryMovements(
            @PathVariable UUID id,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        return ApiResponse.ok(productService.getInventoryMovements(id, page, size));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ApiResponse<Void> delete(@PathVariable UUID id) {
        productService.delete(id);
        return ApiResponse.ok("Ẩn sản phẩm thành công", null);
    }

    private boolean isAdmin(Authentication authentication) {
        return authentication != null
                && authentication.getAuthorities().stream()
                .anyMatch(a -> "ROLE_ADMIN".equals(a.getAuthority()));
    }
}
