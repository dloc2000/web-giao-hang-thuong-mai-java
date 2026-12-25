package com.giaohang.modules.product.service;

import com.giaohang.common.exception.AppException;
import com.giaohang.common.exception.ErrorCode;
import com.giaohang.modules.product.dto.request.CategoryRequest;
import com.giaohang.modules.product.dto.response.CategoryResponse;
import com.giaohang.modules.product.entity.Category;
import com.giaohang.modules.product.repository.CategoryRepository;
import com.giaohang.modules.product.repository.ProductRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class CategoryServiceTest {

    @Mock
    private CategoryRepository categoryRepository;

    @Mock
    private ProductRepository productRepository;

    @InjectMocks
    private CategoryService categoryService;

    @Test
    void create_generatesSlugFromVietnameseName() {
        CategoryRequest request = new CategoryRequest("Điện Thoại Di Động", null, "Nhóm máy", null);
        when(categoryRepository.existsBySlug("dien-thoai-di-dong")).thenReturn(false);
        when(categoryRepository.save(any(Category.class))).thenAnswer(inv -> inv.getArgument(0));

        CategoryResponse response = categoryService.create(request);

        assertThat(response.name()).isEqualTo("Điện Thoại Di Động");
        assertThat(response.slug()).isEqualTo("dien-thoai-di-dong");
        assertThat(response.active()).isTrue();
    }

    @Test
    void create_throwsWhenSlugAlreadyExists() {
        CategoryRequest request = new CategoryRequest("Laptop", "laptop", null, true);
        when(categoryRepository.existsBySlug("laptop")).thenReturn(true);

        assertThatThrownBy(() -> categoryService.create(request))
                .isInstanceOf(AppException.class)
                .extracting(ex -> ((AppException) ex).getErrorCode())
                .isEqualTo(ErrorCode.SLUG_ALREADY_EXISTS);
    }

    @Test
    void update_throwsWhenDeactivatingCategoryWithActiveProducts() {
        UUID id = UUID.randomUUID();
        Category existing = Category.builder().name("Laptop").slug("laptop").active(true).build();
        existing.setId(id);
        CategoryRequest request = new CategoryRequest("Laptop", "laptop", null, false);

        when(categoryRepository.findById(id)).thenReturn(Optional.of(existing));
        when(categoryRepository.existsBySlugAndIdNot("laptop", id)).thenReturn(false);
        when(productRepository.existsByCategoryIdAndActiveTrue(id)).thenReturn(true);

        assertThatThrownBy(() -> categoryService.update(id, request))
                .isInstanceOf(AppException.class)
                .extracting(ex -> ((AppException) ex).getErrorCode())
                .isEqualTo(ErrorCode.CATEGORY_HAS_PRODUCTS);
    }

    @Test
    void delete_softDeletesCategoryWhenNoActiveProducts() {
        UUID id = UUID.randomUUID();
        Category existing = Category.builder().name("Phụ kiện").slug("phu-kien").active(true).build();
        existing.setId(id);

        when(categoryRepository.findById(id)).thenReturn(Optional.of(existing));
        when(productRepository.existsByCategoryIdAndActiveTrue(id)).thenReturn(false);

        categoryService.delete(id);

        assertThat(existing.isActive()).isFalse();
        verify(categoryRepository).save(existing);
    }

    @Test
    void delete_throwsWhenCategoryHasActiveProducts() {
        UUID id = UUID.randomUUID();
        Category existing = Category.builder().name("Phụ kiện").slug("phu-kien").active(true).build();
        existing.setId(id);

        when(categoryRepository.findById(id)).thenReturn(Optional.of(existing));
        when(productRepository.existsByCategoryIdAndActiveTrue(id)).thenReturn(true);

        assertThatThrownBy(() -> categoryService.delete(id))
                .isInstanceOf(AppException.class)
                .extracting(ex -> ((AppException) ex).getErrorCode())
                .isEqualTo(ErrorCode.CATEGORY_HAS_PRODUCTS);
    }

    @Test
    void getAll_respectsIncludeInactiveFlag() {
        Category active = Category.builder().name("A").slug("a").active(true).build();
        when(categoryRepository.findByActiveTrueOrderByUpdatedAtDescNameAsc()).thenReturn(List.of(active));
        when(categoryRepository.findAllByOrderByUpdatedAtDescNameAsc()).thenReturn(List.of(active));

        assertThat(categoryService.getAll(false)).hasSize(1);
        assertThat(categoryService.getAll(true)).hasSize(1);
        verify(categoryRepository).findByActiveTrueOrderByUpdatedAtDescNameAsc();
        verify(categoryRepository).findAllByOrderByUpdatedAtDescNameAsc();
    }
}
