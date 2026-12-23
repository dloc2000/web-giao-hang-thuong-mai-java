package com.giaohang.modules.support.controller;

import com.giaohang.common.dto.ApiResponse;
import com.giaohang.common.dto.PageResponse;
import com.giaohang.modules.support.dto.request.CreateTicketRequest;
import com.giaohang.modules.support.dto.request.UpdateTicketRequest;
import com.giaohang.modules.support.dto.response.TicketResponse;
import com.giaohang.modules.support.entity.TicketStatus;
import com.giaohang.modules.support.service.TicketService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.UUID;

@RestController
@RequestMapping("/api/v1/tickets")
@RequiredArgsConstructor
public class TicketController {

    private final TicketService ticketService;

    @PostMapping
    public ResponseEntity<ApiResponse<TicketResponse>> create(
            Authentication authentication,
            @Valid @RequestBody CreateTicketRequest request
    ) {
        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Đã gửi yêu cầu hỗ trợ", ticketService.create(authentication.getName(), request)));
    }

    @GetMapping("/me")
    public ApiResponse<PageResponse<TicketResponse>> getMyTickets(
            Authentication authentication,
            @PageableDefault(size = 10) Pageable pageable
    ) {
        return ApiResponse.ok(ticketService.getMyTickets(authentication.getName(), pageable));
    }

    @GetMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ApiResponse<PageResponse<TicketResponse>> getAllTickets(
            @RequestParam(required = false) TicketStatus status,
            @PageableDefault(size = 20) Pageable pageable
    ) {
        return ApiResponse.ok(ticketService.getAllTickets(status, pageable));
    }

    @PatchMapping("/{ticketId}")
    @PreAuthorize("hasRole('ADMIN')")
    public ApiResponse<TicketResponse> updateTicket(
            @PathVariable UUID ticketId,
            @Valid @RequestBody UpdateTicketRequest request
    ) {
        return ApiResponse.ok("Đã cập nhật yêu cầu hỗ trợ", ticketService.updateTicket(ticketId, request));
    }
}
