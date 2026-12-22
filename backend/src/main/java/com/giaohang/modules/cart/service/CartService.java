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
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

@Service
@RequiredArgsConstructor
public class CartService {

    private final CartRepository cartRepository;
    private final CartItemRepository cartItemRepository;
    private final ProductService productService;
    private final UserRepository userRepository;

    @Transactional(readOnly = true)
    public CartResponse getCart(String userEmail) {
        User user = findUserByEmail(userEmail);
        return cartRepository.findByUserId(user.getId())
                .map(CartResponse::from)
                .orElseGet(CartResponse::empty);
    }

    @Transactional
    public CartResponse addItem(String userEmail, AddCartItemRequest request) {
        User user = findUserByEmail(userEmail);
        Product product = findActiveProduct(request.productId());
        Cart cart = findOrCreateCart(user);

        CartItem existingItem = cart.getItems().stream()
                .filter(item -> item.getProduct().getId().equals(product.getId()))
                .findFirst()
                .orElse(null);

        int newQuantity = existingItem != null
                ? existingItem.getQuantity() + request.quantity()
                : request.quantity();
        validateStock(product, newQuantity);

        if (existingItem != null) {
            existingItem.setQuantity(newQuantity);
        } else {
            CartItem newItem = CartItem.builder()
                    .product(product)
                    .quantity(newQuantity)
                    .build();
            cart.addItem(newItem);
        }

        return CartResponse.from(cartRepository.save(cart));
    }

    @Transactional
    public CartResponse updateItemQuantity(String userEmail, UUID itemId, UpdateCartItemRequest request) {
        User user = findUserByEmail(userEmail);
        CartItem item = findOwnedItem(itemId, user.getId());
        Product product = item.getProduct();

        if (!product.isActive()) {
            throw new AppException(ErrorCode.PRODUCT_INACTIVE);
        }
        validateStock(product, request.quantity());

        item.setQuantity(request.quantity());
        Cart cart = cartRepository.findByUserId(user.getId())
                .orElseThrow(() -> new AppException(ErrorCode.CART_ITEM_NOT_FOUND));
        return CartResponse.from(cart);
    }

    @Transactional
    public CartResponse removeItem(String userEmail, UUID itemId) {
        User user = findUserByEmail(userEmail);
        CartItem item = findOwnedItem(itemId, user.getId());
        Cart cart = item.getCart();
        cart.removeItem(item);
        return CartResponse.from(cartRepository.save(cart));
    }

    @Transactional
    public CartResponse clearCart(String userEmail) {
        User user = findUserByEmail(userEmail);
        Cart cart = cartRepository.findByUserId(user.getId()).orElse(null);
        if (cart == null) {
            return CartResponse.empty();
        }
        cart.getItems().clear();
        return CartResponse.from(cartRepository.save(cart));
    }

    private User findUserByEmail(String email) {
        return userRepository.findByEmail(email.toLowerCase())
                .orElseThrow(() -> new AppException(ErrorCode.RESOURCE_NOT_FOUND, "Không tìm thấy người dùng"));
    }

    private Product findActiveProduct(UUID productId) {
        Product product = productService.findEntityById(productId);
        if (!product.isActive()) {
            throw new AppException(ErrorCode.PRODUCT_INACTIVE);
        }
        return product;
    }

    private Cart findOrCreateCart(User user) {
        return cartRepository.findByUserId(user.getId())
                .orElseGet(() -> cartRepository.save(Cart.builder().user(user).build()));
    }

    private CartItem findOwnedItem(UUID itemId, UUID userId) {
        return cartItemRepository.findByIdAndCartUserId(itemId, userId)
                .orElseThrow(() -> new AppException(ErrorCode.CART_ITEM_NOT_FOUND));
    }

    private void validateStock(Product product, int requestedQuantity) {
        if (requestedQuantity > product.getStockQuantity()) {
            throw new AppException(
                    ErrorCode.INSUFFICIENT_STOCK,
                    "Số lượng vượt quá tồn kho hiện có (còn " + product.getStockQuantity() + " sản phẩm)"
            );
        }
    }
}
