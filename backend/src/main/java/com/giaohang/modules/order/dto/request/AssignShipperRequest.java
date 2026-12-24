package com.giaohang.modules.order.dto.request;

import jakarta.validation.constraints.NotNull;

import java.util.UUID;

public record AssignShipperRequest(@NotNull UUID shipperId) {}
