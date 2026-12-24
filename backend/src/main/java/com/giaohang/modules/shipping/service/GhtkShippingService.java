package com.giaohang.modules.shipping.service;

import com.giaohang.common.exception.AppException;
import com.giaohang.common.exception.ErrorCode;
import com.giaohang.modules.cart.entity.Cart;
import com.giaohang.modules.cart.entity.CartItem;
import com.giaohang.modules.cart.repository.CartRepository;
import com.giaohang.modules.shipping.config.GhtkProperties;
import com.giaohang.modules.shipping.dto.request.ShippingFeeRequest;
import com.giaohang.modules.shipping.dto.response.GhtkFeeApiResponse;
import com.giaohang.modules.shipping.dto.response.ShippingFeeResponse;
import com.giaohang.modules.user.entity.User;
import com.giaohang.modules.user.repository.UserRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.util.UriComponentsBuilder;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.net.URI;
import java.nio.charset.StandardCharsets;
import java.util.List;

@Slf4j
@Service
public class GhtkShippingService {

    private static final int DEFAULT_WEIGHT_GRAMS = 500;
    private static final int ITEM_FALLBACK_WEIGHT_GRAMS = 200;

    private final RestClient ghtkRestClient;
    private final GhtkProperties properties;
    private final CartRepository cartRepository;
    private final UserRepository userRepository;

    public GhtkShippingService(
            @Qualifier("ghtkRestClient") RestClient ghtkRestClient,
            GhtkProperties properties,
            CartRepository cartRepository,
            UserRepository userRepository
    ) {
        this.ghtkRestClient = ghtkRestClient;
        this.properties = properties;
        this.cartRepository = cartRepository;
        this.userRepository = userRepository;
    }

    public ShippingFeeResponse calculateFee(ShippingFeeRequest request) {
        if (properties.token() == null || properties.token().isBlank()) {
            throw new AppException(ErrorCode.SHIPPING_FEE_ERROR, "Chưa cấu hình GHTK_API_TOKEN trên hệ thống");
        }

        String pickProvince = firstNonBlank(request.pickProvince(), properties.pickProvince(), "Hà Nội");
        String pickDistrict = firstNonBlank(request.pickDistrict(), properties.pickDistrict(), "Quận Cầu Giấy");
        String pickWard = firstNonBlank(request.pickWard(), properties.pickWard(), null);
        String pickAddress = firstNonBlank(request.pickAddress(), properties.pickAddress(), null);
        String recipientDistrict = firstNonBlank(request.district(), request.ward(), request.province().trim());
        String toAreaLabel = (request.ward() != null && !request.ward().isBlank())
                ? request.ward().trim() + ", " + request.province().trim()
                : request.province().trim();
        String transport = firstNonBlank(request.transport(), properties.resolvedDefaultTransport(), "road");
        int weightGrams = (request.weightGrams() != null && request.weightGrams() > 0)
                ? request.weightGrams()
                : DEFAULT_WEIGHT_GRAMS;

        GhtkFeeApiResponse apiResponse = callGhtkFeeApi(
                pickProvince, pickDistrict, pickWard, pickAddress,
                request.province().trim(), recipientDistrict,
                request.ward(), request.address(),
                weightGrams, request.value(), transport, request.deliverOption(), request.tags()
        );

        // Nếu GHTK không khớp tên Phường/Xã nội bộ (trả delivery=false dù tỉnh hợp lệ),
        // tự động gọi lại ở cấp Tỉnh/Thành phố (bỏ ward/address chi tiết).
        boolean hasSubLocation = (request.ward() != null && !request.ward().isBlank())
                || (request.address() != null && !request.address().isBlank());
        if (hasSubLocation && apiResponse != null && apiResponse.success()
                && apiResponse.fee() != null && !apiResponse.fee().delivery()) {
            log.info("GHTK returned delivery=false with ward/address for {}. Retrying at province level.", toAreaLabel);
            GhtkFeeApiResponse fallbackResponse = callGhtkFeeApi(
                    pickProvince, pickDistrict, pickWard, pickAddress,
                    request.province().trim(), request.province().trim(),
                    null, null,
                    weightGrams, request.value(), transport, request.deliverOption(), request.tags()
            );
            if (fallbackResponse != null && fallbackResponse.success()
                    && fallbackResponse.fee() != null && fallbackResponse.fee().delivery()) {
                apiResponse = fallbackResponse;
            }
        }

        if (apiResponse == null || !apiResponse.success() || apiResponse.fee() == null) {
            String reason = (apiResponse != null && apiResponse.message() != null && !apiResponse.message().isBlank())
                    ? apiResponse.message()
                    : "GHTK không trả về kết quả tính phí hợp lệ";
            throw new AppException(ErrorCode.SHIPPING_FEE_ERROR, reason);
        }

        GhtkFeeApiResponse.GhtkFeeDetail detail = apiResponse.fee();
        if (!detail.delivery()) {
            throw new AppException(
                    ErrorCode.SHIPPING_UNAVAILABLE,
                    "GHTK hiện chưa hỗ trợ giao hàng đến " + toAreaLabel
            );
        }

        BigDecimal totalFee = detail.fee() != null ? detail.fee() : BigDecimal.ZERO;
        BigDecimal shipFeeOnly = detail.shipFeeOnly() != null ? detail.shipFeeOnly() : totalFee;
        BigDecimal insuranceFee = detail.insuranceFee() != null ? detail.insuranceFee() : BigDecimal.ZERO;

        List<ShippingFeeResponse.ExtraFeeItem> extraFees = detail.extFees() == null
                ? List.of()
                : detail.extFees().stream()
                .map(ext -> new ShippingFeeResponse.ExtraFeeItem(
                        ext.type(),
                        ext.title(),
                        ext.amount() != null ? ext.amount() : BigDecimal.ZERO,
                        ext.display()
                ))
                .toList();

        return new ShippingFeeResponse(
                "GHTK",
                detail.delivery(),
                totalFee,
                shipFeeOnly,
                insuranceFee,
                extraFees,
                detail.name(),
                detail.deliveryType(),
                transport,
                weightGrams,
                pickDistrict + ", " + pickProvince,
                toAreaLabel
        );
    }

    @Transactional(readOnly = true)
    public ShippingFeeResponse calculateCartFee(String userEmail, ShippingFeeRequest request) {
        User user = userRepository.findByEmail(userEmail.toLowerCase())
                .orElseThrow(() -> new AppException(ErrorCode.RESOURCE_NOT_FOUND, "Không tìm thấy người dùng"));

        Cart cart = cartRepository.findByUserId(user.getId())
                .orElseThrow(() -> new AppException(ErrorCode.CART_EMPTY));

        if (cart.getItems().isEmpty()) {
            throw new AppException(ErrorCode.CART_EMPTY);
        }

        int totalWeight = 0;
        BigDecimal subtotal = BigDecimal.ZERO;
        for (CartItem item : cart.getItems()) {
            int itemWeight = (item.getProduct().getWeightGrams() != null && item.getProduct().getWeightGrams() > 0)
                    ? item.getProduct().getWeightGrams()
                    : ITEM_FALLBACK_WEIGHT_GRAMS;
            totalWeight += itemWeight * item.getQuantity();
            subtotal = subtotal.add(item.getProduct().getPrice().multiply(BigDecimal.valueOf(item.getQuantity())));
        }

        ShippingFeeRequest enriched = new ShippingFeeRequest(
                request.province(),
                request.district(),
                request.ward(),
                request.address(),
                Math.max(ITEM_FALLBACK_WEIGHT_GRAMS, totalWeight),
                subtotal,
                request.transport(),
                request.deliverOption(),
                request.tags(),
                request.pickProvince(),
                request.pickDistrict(),
                request.pickWard(),
                request.pickAddress()
        );
        return calculateFee(enriched);
    }

    private GhtkFeeApiResponse callGhtkFeeApi(
            String pickProvince,
            String pickDistrict,
            String pickWard,
            String pickAddress,
            String province,
            String district,
            String ward,
            String address,
            int weightGrams,
            BigDecimal value,
            String transport,
            String deliverOption,
            List<Integer> tags
    ) {
        UriComponentsBuilder uriBuilder = UriComponentsBuilder
                .fromUriString(properties.resolvedBaseUrl())
                .path("/services/shipment/fee")
                .queryParam("pick_province", pickProvince)
                .queryParam("pick_district", pickDistrict)
                .queryParam("province", province)
                .queryParam("district", district)
                .queryParam("weight", weightGrams)
                .queryParam("transport", transport);

        if (pickWard != null) {
            uriBuilder.queryParam("pick_ward", pickWard);
        }
        if (pickAddress != null) {
            uriBuilder.queryParam("pick_address", pickAddress);
        }
        if (ward != null && !ward.isBlank()) {
            uriBuilder.queryParam("ward", ward.trim());
        }
        if (address != null && !address.isBlank()) {
            uriBuilder.queryParam("address", address.trim());
        }
        if (value != null && value.compareTo(BigDecimal.ZERO) > 0) {
            uriBuilder.queryParam("value", value.setScale(0, RoundingMode.HALF_UP).longValue());
        }
        if (deliverOption != null && !deliverOption.isBlank()) {
            uriBuilder.queryParam("deliver_option", deliverOption.trim());
        }
        if (tags != null) {
            for (Integer tag : tags) {
                if (tag != null) {
                    uriBuilder.queryParam("tags[]", tag);
                }
            }
        }

        URI targetUri = uriBuilder.encode(StandardCharsets.UTF_8).build().toUri();
        try {
            RestClient.RequestHeadersSpec<?> reqSpec = ghtkRestClient.get()
                    .uri(targetUri)
                    .accept(MediaType.APPLICATION_JSON)
                    .header("Token", properties.token().trim());

            if (properties.clientSource() != null && !properties.clientSource().isBlank()) {
                reqSpec = reqSpec.header("X-Client-Source", properties.clientSource().trim());
            }

            return reqSpec.retrieve().body(GhtkFeeApiResponse.class);
        } catch (RestClientException ex) {
            log.error("Failed to call GHTK fee API: {}", ex.getMessage(), ex);
            throw new AppException(ErrorCode.SHIPPING_FEE_ERROR, "Lỗi kết nối tới GHTK API: " + ex.getMessage());
        }
    }

    private String firstNonBlank(String primary, String secondary, String fallback) {
        if (primary != null && !primary.isBlank()) {
            return primary.trim();
        }
        if (secondary != null && !secondary.isBlank()) {
            return secondary.trim();
        }
        return fallback;
    }
}
