package com.giaohang.modules.order.service;

import com.giaohang.common.dto.PageResponse;
import com.giaohang.common.exception.AppException;
import com.giaohang.common.exception.ErrorCode;
import com.giaohang.modules.cart.entity.Cart;
import com.giaohang.modules.cart.entity.CartItem;
import com.giaohang.modules.cart.repository.CartRepository;
import com.giaohang.modules.notification.service.NotificationService;
import com.giaohang.modules.order.dto.request.CheckoutRequest;
import com.giaohang.modules.order.dto.response.OrderResponse;
import com.giaohang.modules.order.entity.Order;
import com.giaohang.modules.order.entity.OrderItem;
import com.giaohang.modules.order.entity.OrderStatus;
import com.giaohang.modules.order.repository.OrderRepository;
import com.giaohang.modules.payment.entity.PaymentMethod;
import com.giaohang.modules.payment.entity.PaymentStatus;
import com.giaohang.modules.product.entity.Product;
import com.giaohang.modules.product.service.ProductService;
import com.giaohang.modules.shipping.dto.request.ShippingFeeRequest;
import com.giaohang.modules.shipping.dto.response.ShippingFeeResponse;
import com.giaohang.modules.shipping.service.GhtkShippingService;
import com.giaohang.modules.user.entity.User;
import com.giaohang.modules.user.entity.Role;
import com.giaohang.modules.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class OrderService {

    private static final DateTimeFormatter ORDER_DATE_FORMAT = DateTimeFormatter.BASIC_ISO_DATE;
    private static final int ITEM_FALLBACK_WEIGHT_GRAMS = 200;

    private final OrderRepository orderRepository;
    private final CartRepository cartRepository;
    private final ProductService productService;
    private final UserRepository userRepository;
    private final GhtkShippingService ghtkShippingService;
    private final NotificationService notificationService;

    @Transactional
    public OrderResponse checkout(String userEmail, CheckoutRequest request) {
        User user = findUserByEmail(userEmail);
        Cart cart = cartRepository.findByUserId(user.getId())
                .orElseThrow(() -> new AppException(ErrorCode.CART_EMPTY));

        if (cart.getItems().isEmpty()) {
            throw new AppException(ErrorCode.CART_EMPTY);
        }

        PaymentMethod paymentMethod = request.paymentMethod() != null ? request.paymentMethod() : PaymentMethod.COD;

        Order order = Order.builder()
                .orderCode(generateOrderCode())
                .user(user)
                .status(OrderStatus.PENDING)
                .paymentMethod(paymentMethod)
                .paymentStatus(paymentMethod == PaymentMethod.PAYOS ? PaymentStatus.PENDING : PaymentStatus.UNPAID)
                .subtotalAmount(BigDecimal.ZERO)
                .shippingFee(BigDecimal.ZERO)
                .totalAmount(BigDecimal.ZERO)
                .recipientName(request.recipientName().trim())
                .recipientPhone(request.recipientPhone().trim())
                .shippingAddress(request.shippingAddress().trim())
                .note(request.note() != null ? request.note().trim() : null)
                .build();

        BigDecimal subtotal = BigDecimal.ZERO;
        int totalWeightGrams = 0;
        for (CartItem cartItem : cart.getItems()) {
            Product product = cartItem.getProduct();
            if (!product.isActive()) {
                throw new AppException(ErrorCode.PRODUCT_INACTIVE,
                        "Sản phẩm " + product.getSku() + " hiện không còn mở bán");
            }

            productService.decreaseStock(product, cartItem.getQuantity());

            BigDecimal lineTotal = product.getPrice().multiply(BigDecimal.valueOf(cartItem.getQuantity()));
            OrderItem orderItem = OrderItem.builder()
                    .product(product)
                    .productName(product.getName())
                    .productSku(product.getSku())
                    .unitPrice(product.getPrice())
                    .quantity(cartItem.getQuantity())
                    .lineTotal(lineTotal)
                    .build();
            order.addItem(orderItem);
            subtotal = subtotal.add(lineTotal);

            int itemWeight = (product.getWeightGrams() != null && product.getWeightGrams() > 0)
                    ? product.getWeightGrams()
                    : ITEM_FALLBACK_WEIGHT_GRAMS;
            totalWeightGrams += itemWeight * cartItem.getQuantity();
        }

        BigDecimal shippingFee = BigDecimal.ZERO;
        if (ghtkShippingService != null
                && request.province() != null && !request.province().isBlank()) {
            ShippingFeeResponse feeQuote = ghtkShippingService.calculateFee(new ShippingFeeRequest(
                    request.province().trim(),
                    request.district() != null && !request.district().isBlank() ? request.district().trim() : null,
                    request.ward(),
                    request.shippingAddress().trim(),
                    Math.max(ITEM_FALLBACK_WEIGHT_GRAMS, totalWeightGrams),
                    subtotal,
                    request.transport(),
                    null,
                    null,
                    null,
                    null,
                    null,
                    null
            ));
            shippingFee = feeQuote.totalFee();
        }

        order.setSubtotalAmount(subtotal);
        order.setShippingFee(shippingFee);
        order.setTotalAmount(subtotal.add(shippingFee));

        Order savedOrder = orderRepository.save(order);

        cart.getItems().clear();
        cartRepository.save(cart);

        if (notificationService != null) {
            notificationService.notifyOrderCreated(savedOrder);
        }

        return OrderResponse.from(savedOrder);
    }

    @Transactional
    public OrderResponse updateOrderStatus(String actorEmail, UUID orderId, OrderStatus nextStatus) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new AppException(ErrorCode.ORDER_NOT_FOUND));
        User actor = findUserByEmail(actorEmail);
        if (actor.getRole() == Role.SHIPPER && (order.getAssignedShipper() == null
                || !order.getAssignedShipper().getId().equals(actor.getId()))) {
            throw new AppException(ErrorCode.FORBIDDEN);
        }
        OrderStatus oldStatus = order.getStatus();
        if (oldStatus == nextStatus) {
            return OrderResponse.from(order);
        }
        if (!isAllowedTransition(oldStatus, nextStatus)) {
            throw new AppException(ErrorCode.INVALID_ORDER_TRANSITION);
        }
        if (actor.getRole() == Role.SHIPPER && !isAllowedShipperTransition(oldStatus, nextStatus)) {
            throw new AppException(ErrorCode.FORBIDDEN);
        }
        if (nextStatus == OrderStatus.SHIPPING && order.getAssignedShipper() == null) {
            throw new AppException(ErrorCode.INVALID_ORDER_TRANSITION, "Cần gán shipper trước khi chuyển đơn sang đang giao");
        }
        order.setStatus(nextStatus);
        Order saved = orderRepository.save(order);
        if (notificationService != null) {
            notificationService.notifyOrderStatusChanged(saved, oldStatus, nextStatus);
        }
        return OrderResponse.from(saved);
    }

    @Transactional(readOnly = true)
    public PageResponse<OrderResponse> getAdminOrders(Pageable pageable) {
        return PageResponse.from(orderRepository.findAllByOrderByCreatedAtDesc(pageable).map(OrderResponse::from));
    }

    @Transactional(readOnly = true)
    public PageResponse<OrderResponse> getShipperOrders(String email, Pageable pageable) {
        User shipper = findUserByEmail(email);
        if (shipper.getRole() != Role.SHIPPER) throw new AppException(ErrorCode.FORBIDDEN);
        return PageResponse.from(orderRepository.findByAssignedShipperIdOrderByCreatedAtDesc(shipper.getId(), pageable)
                .map(OrderResponse::from));
    }

    @Transactional
    public OrderResponse assignShipper(UUID orderId, UUID shipperId) {
        Order order = orderRepository.findById(orderId).orElseThrow(() -> new AppException(ErrorCode.ORDER_NOT_FOUND));
        User shipper = userRepository.findById(shipperId)
                .filter(user -> user.getRole() == Role.SHIPPER && user.isActive())
                .orElseThrow(() -> new AppException(ErrorCode.SHIPPER_NOT_FOUND));
        if (order.getStatus() == OrderStatus.DELIVERED || order.getStatus() == OrderStatus.CANCELLED || order.getStatus() == OrderStatus.RETURNED) {
            throw new AppException(ErrorCode.INVALID_ORDER_TRANSITION, "Không thể gán shipper cho đơn đã kết thúc");
        }
        order.setAssignedShipper(shipper);
        return OrderResponse.from(orderRepository.save(order));
    }

    private boolean isAllowedTransition(OrderStatus from, OrderStatus to) {
        return switch (from) {
            case PENDING -> to == OrderStatus.PROCESSING || to == OrderStatus.CANCELLED || to == OrderStatus.ON_HOLD;
            case PROCESSING -> to == OrderStatus.SHIPPING || to == OrderStatus.CANCELLED || to == OrderStatus.ON_HOLD;
            case SHIPPING -> to == OrderStatus.DELIVERED || to == OrderStatus.ON_HOLD || to == OrderStatus.RETURNED;
            case ON_HOLD -> to == OrderStatus.PROCESSING || to == OrderStatus.SHIPPING || to == OrderStatus.CANCELLED || to == OrderStatus.RETURNED;
            case DELIVERED, CANCELLED, RETURNED -> false;
        };
    }

    private boolean isAllowedShipperTransition(OrderStatus from, OrderStatus to) {
        return (from == OrderStatus.PROCESSING && to == OrderStatus.SHIPPING)
                || (from == OrderStatus.SHIPPING && (to == OrderStatus.DELIVERED
                || to == OrderStatus.ON_HOLD || to == OrderStatus.RETURNED))
                || (from == OrderStatus.ON_HOLD && to == OrderStatus.SHIPPING);
    }

    @Transactional(readOnly = true)
    public PageResponse<OrderResponse> getMyOrders(String userEmail, Pageable pageable) {
        User user = findUserByEmail(userEmail);
        Page<OrderResponse> page = orderRepository
                .findByUserIdOrderByCreatedAtDesc(user.getId(), pageable)
                .map(OrderResponse::from);
        return PageResponse.from(page);
    }

    @Transactional(readOnly = true)
    public OrderResponse getMyOrderById(String userEmail, UUID orderId) {
        User user = findUserByEmail(userEmail);
        Order order = orderRepository.findByIdAndUserId(orderId, user.getId())
                .orElseThrow(() -> new AppException(ErrorCode.ORDER_NOT_FOUND));
        return OrderResponse.from(order);
    }

    private User findUserByEmail(String email) {
        return userRepository.findByEmail(email.toLowerCase())
                .orElseThrow(() -> new AppException(ErrorCode.RESOURCE_NOT_FOUND, "Không tìm thấy người dùng"));
    }

    private String generateOrderCode() {
        String datePart = LocalDate.now().format(ORDER_DATE_FORMAT);
        String randomPart = UUID.randomUUID().toString().replace("-", "").substring(0, 6).toUpperCase();
        return "ORD-" + datePart + "-" + randomPart;
    }
}
