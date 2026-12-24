package com.giaohang.modules.support.service;

import com.giaohang.common.dto.PageResponse;
import com.giaohang.common.exception.AppException;
import com.giaohang.common.exception.ErrorCode;
import com.giaohang.modules.notification.event.TicketCreatedEvent;
import com.giaohang.modules.notification.event.TicketUpdatedEvent;
import com.giaohang.modules.order.entity.Order;
import com.giaohang.modules.order.repository.OrderRepository;
import com.giaohang.modules.support.dto.request.CreateTicketRequest;
import com.giaohang.modules.support.dto.request.UpdateTicketRequest;
import com.giaohang.modules.support.dto.response.TicketResponse;
import com.giaohang.modules.support.entity.SupportTicket;
import com.giaohang.modules.support.entity.TicketPriority;
import com.giaohang.modules.support.entity.TicketStatus;
import com.giaohang.modules.support.repository.SupportTicketRepository;
import com.giaohang.modules.user.entity.User;
import com.giaohang.modules.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class TicketService {

    private static final DateTimeFormatter TICKET_DATE_FORMAT = DateTimeFormatter.BASIC_ISO_DATE;

    private final SupportTicketRepository ticketRepository;
    private final OrderRepository orderRepository;
    private final UserRepository userRepository;
    private final ApplicationEventPublisher eventPublisher;

    @Transactional
    public TicketResponse create(String userEmail, CreateTicketRequest request) {
        User customer = findUserByEmail(userEmail);
        Order order = orderRepository.findByIdAndUserId(request.orderId(), customer.getId())
                .orElseThrow(() -> new AppException(ErrorCode.ORDER_NOT_FOUND));

        SupportTicket ticket = SupportTicket.builder()
                .ticketCode(generateTicketCode())
                .order(order)
                .customer(customer)
                .subject(request.subject().trim())
                .description(request.description().trim())
                .priority(request.priority() != null ? request.priority() : TicketPriority.MEDIUM)
                .status(TicketStatus.OPEN)
                .build();
        SupportTicket saved = ticketRepository.save(ticket);
        eventPublisher.publishEvent(new TicketCreatedEvent(
                saved.getId(),
                saved.getTicketCode(),
                order.getOrderCode(),
                customer.getFullName(),
                customer.getEmail(),
                saved.getSubject(),
                saved.getPriority().name()
        ));
        return TicketResponse.from(saved);
    }

    @Transactional(readOnly = true)
    public PageResponse<TicketResponse> getMyTickets(String userEmail, Pageable pageable) {
        User customer = findUserByEmail(userEmail);
        Page<TicketResponse> page = ticketRepository
                .findByCustomerIdOrderByCreatedAtDesc(customer.getId(), pageable)
                .map(TicketResponse::from);
        return PageResponse.from(page);
    }

    @Transactional(readOnly = true)
    public PageResponse<TicketResponse> getAllTickets(TicketStatus status, Pageable pageable) {
        Page<SupportTicket> page = status != null
                ? ticketRepository.findByStatusOrderByCreatedAtDesc(status, pageable)
                : ticketRepository.findAllByOrderByCreatedAtDesc(pageable);
        return PageResponse.from(page.map(TicketResponse::from));
    }

    @Transactional
    public TicketResponse updateTicket(UUID ticketId, UpdateTicketRequest request) {
        SupportTicket ticket = ticketRepository.findById(ticketId)
                .orElseThrow(() -> new AppException(ErrorCode.TICKET_NOT_FOUND));

        ticket.setStatus(request.status());
        ticket.setAdminNote(request.adminNote() != null ? request.adminNote().trim() : null);
        if (request.status() == TicketStatus.RESOLVED && ticket.getResolvedAt() == null) {
            ticket.setResolvedAt(Instant.now());
        }
        SupportTicket saved = ticketRepository.save(ticket);
        eventPublisher.publishEvent(new TicketUpdatedEvent(
                saved.getId(),
                saved.getTicketCode(),
                saved.getOrder().getOrderCode(),
                saved.getCustomer().getFullName(),
                saved.getCustomer().getEmail(),
                saved.getSubject(),
                saved.getStatus().name(),
                saved.getAdminNote()
        ));
        return TicketResponse.from(saved);
    }

    private User findUserByEmail(String email) {
        return userRepository.findByEmail(email.toLowerCase())
                .orElseThrow(() -> new AppException(ErrorCode.RESOURCE_NOT_FOUND, "Không tìm thấy người dùng"));
    }

    private String generateTicketCode() {
        String datePart = LocalDate.now().format(TICKET_DATE_FORMAT);
        String randomPart = UUID.randomUUID().toString().replace("-", "").substring(0, 6).toUpperCase();
        return "TK-" + datePart + "-" + randomPart;
    }
}
