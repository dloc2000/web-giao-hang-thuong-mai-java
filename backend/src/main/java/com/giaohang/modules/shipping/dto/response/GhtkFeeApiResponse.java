package com.giaohang.modules.shipping.dto.response;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;

import java.math.BigDecimal;
import java.util.List;

@JsonIgnoreProperties(ignoreUnknown = true)
public record GhtkFeeApiResponse(
        boolean success,
        String message,
        @JsonProperty("log_id")
        String logId,
        GhtkFeeDetail fee
) {

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record GhtkFeeDetail(
            String name,
            BigDecimal fee,
            @JsonProperty("ship_fee_only")
            BigDecimal shipFeeOnly,
            @JsonProperty("insurance_fee")
            BigDecimal insuranceFee,
            @JsonProperty("include_vat")
            Integer includeVat,
            @JsonProperty("cost_id")
            Long costId,
            @JsonProperty("delivery_type")
            String deliveryType,
            String dt,
            boolean delivery,
            @JsonProperty("extFees")
            List<GhtkExtraFee> extFees
    ) {
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record GhtkExtraFee(
            String display,
            String title,
            BigDecimal amount,
            String type
    ) {
    }
}
