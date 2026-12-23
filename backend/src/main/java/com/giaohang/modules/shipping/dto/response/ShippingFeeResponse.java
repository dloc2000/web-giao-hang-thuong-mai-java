package com.giaohang.modules.shipping.dto.response;

import java.math.BigDecimal;
import java.util.List;

public record ShippingFeeResponse(
        String carrier,
        boolean deliverable,
        BigDecimal totalFee,
        BigDecimal shipFeeOnly,
        BigDecimal insuranceFee,
        List<ExtraFeeItem> extraFees,
        String areaName,
        String deliveryType,
        String transport,
        int weightGrams,
        String pickupLocation,
        String deliveryLocation
) {
    public record ExtraFeeItem(
            String type,
            String title,
            BigDecimal amount,
            String display
    ) {
    }
}
