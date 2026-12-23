package com.giaohang.modules.order.service;

import com.giaohang.common.exception.AppException;
import com.giaohang.common.exception.ErrorCode;
import com.giaohang.modules.cart.entity.Cart;
import com.giaohang.modules.cart.entity.CartItem;
import com.giaohang.modules.cart.repository.CartRepository;
import com.giaohang.modules.notification.service.NotificationService;
import com.giaohang.modules.order.dto.request.CheckoutRequest;
import com.giaohang.modules.order.dto.response.OrderResponse;
import com.giaohang.modules.order.entity.Order;
import com.giaohang.modules.order.entity.OrderStatus;
import com.giaohang.modules.order.repository.OrderRepository;
import com.giaohang.modules.product.entity.Product;
import com.giaohang.modules.product.service.ProductService;
import com.giaohang.modules.shipping.service.GhtkShippingService;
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
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class OrderServiceTest {

    @Mock
    private OrderRepository orderRepository;

    @Mock
    private CartRepository cartRepository;

    @Mock
    private ProductService productService;

    @Mock
    private UserRepository userRepository;

    @Mock
    private GhtkShippingService ghtkShippingService;

    @Mock
    private NotificationService notificationService;

    @InjectMocks
    private OrderService orderService;

    private User sampleUser() {
        User user = User.builder().email("loc@giaohang.vn").fullName("Loc").password("hash").build();
        user.setId(UUID.randomUUID());
        return user;
    }

    private Product sampleProduct(int stock, boolean active) {
        Product product = Product.builder()
                .name("Củ sạc GaN 65W")
                .slug("cu-sac-gan-65w")
                .sku("CHG-65W")
                .price(new BigDecimal("500000.00"))
                .stockQuantity(stock)
                .active(active)
                .build();
        product.setId(UUID.randomUUID());
        return product;
    }

    private CheckoutRequest sampleRequest() {
        return new CheckoutRequest("Nguyễn Văn Lộc", "0901234567", "123 Lê Lợi, Q1, TP.HCM", "Gọi trước khi giao");
    }

    @Test
    void checkout_createsPendingOrderDeductsStockAndClearsCart() {
        User user = sampleUser();
        Product product = sampleProduct(10, true);
        Cart cart = Cart.builder().user(user).build();
        cart.setId(UUID.randomUUID());
        cart.addItem(CartItem.builder().product(product).quantity(2).build());

        when(userRepository.findByEmail("loc@giaohang.vn")).thenReturn(Optional.of(user));
        when(cartRepository.findByUserId(user.getId())).thenReturn(Optional.of(cart));
        when(orderRepository.save(any(Order.class))).thenAnswer(inv -> inv.getArgument(0));
        when(cartRepository.save(any(Cart.class))).thenAnswer(inv -> inv.getArgument(0));

        OrderResponse response = orderService.checkout("loc@giaohang.vn", sampleRequest());

        assertThat(response.status()).isEqualTo(OrderStatus.PENDING);
        assertThat(response.orderCode()).startsWith("ORD-");
        assertThat(response.subtotalAmount()).isEqualByComparingTo("1000000.00");
        assertThat(response.totalAmount()).isEqualByComparingTo("1000000.00");
        assertThat(response.items()).hasSize(1);
        assertThat(response.items().getFirst().productSku()).isEqualTo("CHG-65W");
        assertThat(cart.getItems()).isEmpty();
        verify(productService).decreaseStock(product, 2);
        verify(cartRepository).save(cart);
        verify(notificationService).notifyOrderCreated(any(Order.class));
    }

    @Test
    void checkout_throwsWhenCartEmpty() {
        User user = sampleUser();
        Cart cart = Cart.builder().user(user).build();

        when(userRepository.findByEmail("loc@giaohang.vn")).thenReturn(Optional.of(user));
        when(cartRepository.findByUserId(user.getId())).thenReturn(Optional.of(cart));

        assertThatThrownBy(() -> orderService.checkout("loc@giaohang.vn", sampleRequest()))
                .isInstanceOf(AppException.class)
                .extracting(ex -> ((AppException) ex).getErrorCode())
                .isEqualTo(ErrorCode.CART_EMPTY);
    }

    @Test
    void checkout_throwsWhenProductInactive() {
        User user = sampleUser();
        Product product = sampleProduct(10, false);
        Cart cart = Cart.builder().user(user).build();
        cart.addItem(CartItem.builder().product(product).quantity(1).build());

        when(userRepository.findByEmail("loc@giaohang.vn")).thenReturn(Optional.of(user));
        when(cartRepository.findByUserId(user.getId())).thenReturn(Optional.of(cart));

        assertThatThrownBy(() -> orderService.checkout("loc@giaohang.vn", sampleRequest()))
                .isInstanceOf(AppException.class)
                .extracting(ex -> ((AppException) ex).getErrorCode())
                .isEqualTo(ErrorCode.PRODUCT_INACTIVE);
    }
}
