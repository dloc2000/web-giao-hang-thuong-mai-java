package com.giaohang.modules.cart.service;

import com.giaohang.common.exception.AppException;
import com.giaohang.common.exception.ErrorCode;
import com.giaohang.modules.cart.dto.request.AddCartItemRequest;
import com.giaohang.modules.cart.dto.request.UpdateCartItemRequest;
import com.giaohang.modules.cart.dto.response.CartResponse;
import com.giaohang.modules.cart.entity.Cart;
import com.giaohang.modules.cart.entity.CartItem;
import com.giaohang.modules.cart.repository.CartItemRepository;
import com.giaohang.modules.cart.repository.CartRepository;
import com.giaohang.modules.product.entity.Product;
import com.giaohang.modules.product.service.ProductService;
import com.giaohang.modules.user.entity.User;
import com.giaohang.modules.user.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class CartServiceTest {

    @Mock
    private CartRepository cartRepository;

    @Mock
    private CartItemRepository cartItemRepository;

    @Mock
    private ProductService productService;

    @Mock
    private UserRepository userRepository;

    @InjectMocks
    private CartService cartService;

    private User sampleUser() {
        User user = User.builder().email("loc@giaohang.vn").fullName("Loc").password("hash").build();
        user.setId(UUID.randomUUID());
        return user;
    }

    private Product sampleProduct(int stock, boolean active) {
        Product product = Product.builder()
                .name("Cáp USB-C")
                .slug("cap-usb-c")
                .sku("CAB-01")
                .price(new BigDecimal("100000.00"))
                .stockQuantity(stock)
                .active(active)
                .build();
        product.setId(UUID.randomUUID());
        return product;
    }

    @Test
    void getCart_returnsEmptyWhenUserHasNoCart() {
        User user = sampleUser();
        when(userRepository.findByEmail("loc@giaohang.vn")).thenReturn(Optional.of(user));
        when(cartRepository.findByUserId(user.getId())).thenReturn(Optional.empty());

        CartResponse response = cartService.getCart("loc@giaohang.vn");

        assertThat(response.items()).isEmpty();
        assertThat(response.totalItems()).isZero();
        assertThat(response.totalAmount()).isEqualByComparingTo(BigDecimal.ZERO);
    }

    @Test
    void addItem_mergesQuantityWhenProductAlreadyInCart() {
        User user = sampleUser();
        Product product = sampleProduct(10, true);
        Cart cart = Cart.builder().user(user).build();
        cart.setId(UUID.randomUUID());
        CartItem existing = CartItem.builder().product(product).quantity(2).build();
        existing.setId(UUID.randomUUID());
        cart.addItem(existing);

        when(userRepository.findByEmail("loc@giaohang.vn")).thenReturn(Optional.of(user));
        when(productService.findEntityById(product.getId())).thenReturn(product);
        when(cartRepository.findByUserId(user.getId())).thenReturn(Optional.of(cart));
        when(cartRepository.save(any(Cart.class))).thenAnswer(inv -> inv.getArgument(0));

        CartResponse response = cartService.addItem("loc@giaohang.vn", new AddCartItemRequest(product.getId(), 3));

        assertThat(response.items()).hasSize(1);
        assertThat(response.totalItems()).isEqualTo(5);
        assertThat(response.totalAmount()).isEqualByComparingTo("500000.00");
    }

    @Test
    void addItem_throwsWhenProductInactive() {
        User user = sampleUser();
        Product product = sampleProduct(10, false);

        when(userRepository.findByEmail("loc@giaohang.vn")).thenReturn(Optional.of(user));
        when(productService.findEntityById(product.getId())).thenReturn(product);

        assertThatThrownBy(() -> cartService.addItem("loc@giaohang.vn", new AddCartItemRequest(product.getId(), 1)))
                .isInstanceOf(AppException.class)
                .extracting(ex -> ((AppException) ex).getErrorCode())
                .isEqualTo(ErrorCode.PRODUCT_INACTIVE);
    }

    @Test
    void addItem_throwsWhenQuantityExceedsStock() {
        User user = sampleUser();
        Product product = sampleProduct(2, true);
        Cart cart = Cart.builder().user(user).build();

        when(userRepository.findByEmail("loc@giaohang.vn")).thenReturn(Optional.of(user));
        when(productService.findEntityById(product.getId())).thenReturn(product);
        when(cartRepository.findByUserId(user.getId())).thenReturn(Optional.of(cart));

        assertThatThrownBy(() -> cartService.addItem("loc@giaohang.vn", new AddCartItemRequest(product.getId(), 5)))
                .isInstanceOf(AppException.class)
                .extracting(ex -> ((AppException) ex).getErrorCode())
                .isEqualTo(ErrorCode.INSUFFICIENT_STOCK);
    }

    @Test
    void updateItemQuantity_updatesOwnedItem() {
        User user = sampleUser();
        Product product = sampleProduct(10, true);
        Cart cart = Cart.builder().user(user).build();
        cart.setId(UUID.randomUUID());
        CartItem item = CartItem.builder().product(product).quantity(1).build();
        item.setId(UUID.randomUUID());
        cart.addItem(item);

        when(userRepository.findByEmail("loc@giaohang.vn")).thenReturn(Optional.of(user));
        when(cartItemRepository.findByIdAndCartUserId(item.getId(), user.getId())).thenReturn(Optional.of(item));
        when(cartRepository.findByUserId(user.getId())).thenReturn(Optional.of(cart));

        CartResponse response = cartService.updateItemQuantity(
                "loc@giaohang.vn",
                item.getId(),
                new UpdateCartItemRequest(4)
        );

        assertThat(response.totalItems()).isEqualTo(4);
        assertThat(response.totalAmount()).isEqualByComparingTo("400000.00");
    }

    @Test
    void removeItem_removesItemFromCart() {
        User user = sampleUser();
        Product product = sampleProduct(10, true);
        Cart cart = Cart.builder().user(user).build();
        cart.setId(UUID.randomUUID());
        CartItem item = CartItem.builder().product(product).quantity(2).build();
        item.setId(UUID.randomUUID());
        cart.addItem(item);

        when(userRepository.findByEmail("loc@giaohang.vn")).thenReturn(Optional.of(user));
        when(cartItemRepository.findByIdAndCartUserId(item.getId(), user.getId())).thenReturn(Optional.of(item));
        when(cartRepository.save(any(Cart.class))).thenAnswer(inv -> inv.getArgument(0));

        CartResponse response = cartService.removeItem("loc@giaohang.vn", item.getId());

        assertThat(response.items()).isEmpty();
        assertThat(response.totalItems()).isZero();
    }
}
