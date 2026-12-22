package com.giaohang.modules.product.controller;

import com.giaohang.common.dto.ApiResponse;
import com.giaohang.common.dto.PageResponse;
import com.giaohang.modules.product.dto.request.InventoryAdjustmentRequest;
import com.giaohang.modules.product.dto.request.ProductRequest;
import com.giaohang.modules.product.dto.request.UpdateProductStatusRequest;
import com.giaohang.modules.product.dto.response.InventoryMovementResponse;
import com.giaohang.modules.product.dto.response.ProductResponse;
import com.giaohang.modules.product.dto.response.ProductSummaryResponse;
import com.giaohang.modules.product.dto.response.ProductVariantResponse;
import com.giaohang.modules.product.entity.ProductStatus;
import com.giaohang.modules.product.service.ProductService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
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
            @RequestParam(required = false) ProductStatus status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "12") int size,
            @RequestParam(defaultValue = "createdAt") String sortBy,
            @RequestParam(defaultValue = "desc") String sortDir
    ) {
        return ApiResponse.ok(productService.search(keyword, categoryId, status, page, size, sortBy, sortDir));
    }

    @GetMapping("/summary")
    public ApiResponse<ProductSummaryResponse> getSummary() {
        return ApiResponse.ok(productService.getSummary());
    }

    @GetMapping("/{id}")
    public ApiResponse<ProductResponse> findById(@PathVariable UUID id) {
        return ApiResponse.ok(productService.findById(id));
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<ProductResponse>> create(
            @Valid @RequestBody ProductRequest request,
            Authentication authentication
    ) {
        String email = authentication != null ? authentication.getName() : null;
        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Tạo sản phẩm thành công", productService.create(request, email)));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ApiResponse<ProductResponse> update(
            @PathVariable UUID id,
            @Valid @RequestBody ProductRequest request,
            Authentication authentication
    ) {
        String email = authentication != null ? authentication.getName() : null;
        return ApiResponse.ok("Cập nhật sản phẩm thành công", productService.update(id, request, email));
    }

    @PatchMapping("/{id}/status")
    @PreAuthorize("hasRole('ADMIN')")
    public ApiResponse<ProductResponse> updateStatus(
            @PathVariable UUID id,
            @Valid @RequestBody UpdateProductStatusRequest request
    ) {
        return ApiResponse.ok("Cập nhật trạng thái thành công", productService.updateStatus(id, request.status()));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ApiResponse<Void> delete(@PathVariable UUID id) {
        productService.softDelete(id);
        return ApiResponse.ok("Xóa sản phẩm thành công", null);
    }

    @PostMapping("/variants/{variantId}/inventory")
    @PreAuthorize("hasRole('ADMIN')")
    public ApiResponse<ProductVariantResponse> adjustInventory(
            @PathVariable UUID variantId,
            @Valid @RequestBody InventoryAdjustmentRequest request,
            Authentication authentication
    ) {
        String email = authentication != null ? authentication.getName() : null;
        return ApiResponse.ok("Điều chỉnh tồn kho thành công", productService.adjustInventory(variantId, request, email));
    }

    @GetMapping("/variants/{variantId}/inventory-movements")
    @PreAuthorize("hasRole('ADMIN')")
    public ApiResponse<PageResponse<InventoryMovementResponse>> getInventoryMovements(
            @PathVariable UUID variantId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        return ApiResponse.ok(productService.getInventoryMovements(variantId, page, size));
    }
}
