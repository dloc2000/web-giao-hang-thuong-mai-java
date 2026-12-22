package com.giaohang.modules.product.service;

import com.giaohang.common.dto.PageResponse;
import com.giaohang.common.exception.AppException;
import com.giaohang.common.exception.ErrorCode;
import com.giaohang.modules.product.dto.request.AdjustStockRequest;
import com.giaohang.modules.product.dto.request.ProductRequest;
import com.giaohang.modules.product.dto.response.ProductResponse;
import com.giaohang.modules.product.entity.Category;
import com.giaohang.modules.product.entity.Product;
import com.giaohang.modules.product.repository.ProductRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.jpa.domain.Specification;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ProductServiceTest {

    @Mock
    private ProductRepository productRepository;

    @Mock
    private CategoryService categoryService;

    @InjectMocks
    private ProductService productService;

    @Test
    void create_normalizesSkuAndGeneratesSlug() {
        UUID categoryId = UUID.randomUUID();
        Category category = Category.builder().name("Điện thoại").slug("dien-thoai").active(true).build();
        category.setId(categoryId);

        ProductRequest request = new ProductRequest(
                "Ốp lưng iPhone 16",
                null,
                " ip16-case ",
                "Chống sốc",
                new BigDecimal("199000.00"),
                null,
                "https://cdn.example.com/case.png",
                categoryId,
                null
        );

        when(productRepository.existsBySlug("op-lung-iphone-16")).thenReturn(false);
        when(productRepository.existsBySku("IP16-CASE")).thenReturn(false);
        when(categoryService.findEntityById(categoryId)).thenReturn(category);
        when(productRepository.save(any(Product.class))).thenAnswer(inv -> inv.getArgument(0));

        ProductResponse response = productService.create(request);

        assertThat(response.slug()).isEqualTo("op-lung-iphone-16");
        assertThat(response.sku()).isEqualTo("IP16-CASE");
        assertThat(response.stockQuantity()).isZero();
        assertThat(response.active()).isTrue();
        assertThat(response.categoryId()).isEqualTo(categoryId);
    }

    @Test
    void create_throwsWhenSkuAlreadyExists() {
        ProductRequest request = new ProductRequest(
                "Sạc nhanh",
                "sac-nhanh",
                "chg-01",
                null,
                new BigDecimal("250000.00"),
                10,
                null,
                UUID.randomUUID(),
                true
        );

        when(productRepository.existsBySlug("sac-nhanh")).thenReturn(false);
        when(productRepository.existsBySku("CHG-01")).thenReturn(true);

        assertThatThrownBy(() -> productService.create(request))
                .isInstanceOf(AppException.class)
                .extracting(ex -> ((AppException) ex).getErrorCode())
                .isEqualTo(ErrorCode.SKU_ALREADY_EXISTS);
    }

    @Test
    void delete_softDeletesProduct() {
        UUID id = UUID.randomUUID();
        Category category = Category.builder().name("C").slug("c").active(true).build();
        category.setId(UUID.randomUUID());
        Product product = Product.builder()
                .name("Chuột")
                .slug("chuot")
                .sku("MOU-1")
                .price(new BigDecimal("100000.00"))
                .stockQuantity(5)
                .active(true)
                .category(category)
                .build();
        product.setId(id);

        when(productRepository.findById(id)).thenReturn(Optional.of(product));

        productService.delete(id);

        assertThat(product.isActive()).isFalse();
        verify(productRepository).save(product);
    }

    @Test
    @SuppressWarnings("unchecked")
    void search_returnsPageResponse() {
        Category category = Category.builder().name("Phụ kiện").slug("phu-kien").active(true).build();
        category.setId(UUID.randomUUID());
        Product product = Product.builder()
                .name("Cáp USB-C")
                .slug("cap-usb-c")
                .sku("CAB-1")
                .price(new BigDecimal("99000.00"))
                .stockQuantity(20)
                .active(true)
                .category(category)
                .build();
        product.setId(UUID.randomUUID());

        PageRequest pageable = PageRequest.of(0, 10);
        when(productRepository.findAll(any(Specification.class), any(PageRequest.class)))
                .thenReturn(new PageImpl<>(List.of(product), pageable, 1));

        PageResponse<ProductResponse> result = productService.search("usb", null, null, null, true, pageable);

        assertThat(result.items()).hasSize(1);
        assertThat(result.totalElements()).isEqualTo(1);
        assertThat(result.items().getFirst().sku()).isEqualTo("CAB-1");
    }

    @Test
    void adjustStock_updatesStockQuantity() {
        UUID id = UUID.randomUUID();
        Category category = Category.builder().name("C").slug("c").active(true).build();
        category.setId(UUID.randomUUID());
        Product product = Product.builder()
                .name("Chuột")
                .slug("chuot")
                .sku("MOU-1")
                .price(new BigDecimal("100000.00"))
                .stockQuantity(5)
                .active(true)
                .category(category)
                .build();
        product.setId(id);

        when(productRepository.findById(id)).thenReturn(Optional.of(product));
        when(productRepository.save(any(Product.class))).thenAnswer(inv -> inv.getArgument(0));

        ProductResponse response = productService.adjustStock(id, new AdjustStockRequest(10, "Nhập kho"));

        assertThat(response.stockQuantity()).isEqualTo(15);
    }

    @Test
    void decreaseStock_throwsWhenInsufficientStock() {
        Product product = Product.builder()
                .name("Bàn phím")
                .slug("ban-phim")
                .sku("KB-1")
                .price(new BigDecimal("500000.00"))
                .stockQuantity(2)
                .active(true)
                .build();

        assertThatThrownBy(() -> productService.decreaseStock(product, 5))
                .isInstanceOf(AppException.class)
                .extracting(ex -> ((AppException) ex).getErrorCode())
                .isEqualTo(ErrorCode.INSUFFICIENT_STOCK);
    }
}
