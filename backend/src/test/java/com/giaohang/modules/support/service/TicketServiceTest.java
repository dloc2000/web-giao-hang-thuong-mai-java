package com.giaohang.modules.support.service;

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
import com.giaohang.modules.user.entity.Role;
import com.giaohang.modules.user.entity.User;
import com.giaohang.modules.user.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.context.ApplicationEventPublisher;

import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class TicketServiceTest {

    @Mock
    private SupportTicketRepository ticketRepository;

    @Mock
    private OrderRepository orderRepository;

    @Mock
    private UserRepository userRepository;

    @Mock
    private ApplicationEventPublisher eventPublisher;

    @InjectMocks
    private TicketService ticketService;

    @Test
    void create_createsOpenTicketLinkedToOwnedOrder() {
        User customer = User.builder().email("khach@giaohang.vn").fullName("Khach").password("hash").role(Role.CUSTOMER).build();
        customer.setId(UUID.randomUUID());
        Order order = Order.builder().orderCode("ORD-20261222-ABCDEF").user(customer).build();
        order.setId(UUID.randomUUID());

        when(userRepository.findByEmail("khach@giaohang.vn")).thenReturn(Optional.of(customer));
        when(orderRepository.findByIdAndUserId(order.getId(), customer.getId())).thenReturn(Optional.of(order));
        when(ticketRepository.save(any(SupportTicket.class))).thenAnswer(inv -> inv.getArgument(0));

        TicketResponse response = ticketService.create(
                "khach@giaohang.vn",
                new CreateTicketRequest(order.getId(), "Hàng bị trầy", "Hộp móp khi nhận", TicketPriority.HIGH)
        );

        assertThat(response.ticketCode()).startsWith("TK-");
        assertThat(response.status()).isEqualTo(TicketStatus.OPEN);
        assertThat(response.priority()).isEqualTo(TicketPriority.HIGH);
        assertThat(response.orderCode()).isEqualTo("ORD-20261222-ABCDEF");
        verify(eventPublisher).publishEvent(any(TicketCreatedEvent.class));
    }

    @Test
    void create_throwsWhenOrderNotOwnedByCustomer() {
        User customer = User.builder().email("khach@giaohang.vn").fullName("Khach").password("hash").role(Role.CUSTOMER).build();
        customer.setId(UUID.randomUUID());
        UUID otherOrderId = UUID.randomUUID();

        when(userRepository.findByEmail("khach@giaohang.vn")).thenReturn(Optional.of(customer));
        when(orderRepository.findByIdAndUserId(otherOrderId, customer.getId())).thenReturn(Optional.empty());

        assertThatThrownBy(() -> ticketService.create(
                "khach@giaohang.vn",
                new CreateTicketRequest(otherOrderId, "Test", "Desc", null)
        ))
                .isInstanceOf(AppException.class)
                .extracting(ex -> ((AppException) ex).getErrorCode())
                .isEqualTo(ErrorCode.ORDER_NOT_FOUND);
    }

    @Test
    void updateTicket_setsResolvedAtWhenResolved() {
        User customer = User.builder().email("khach@giaohang.vn").fullName("Khach").password("hash").role(Role.CUSTOMER).build();
        customer.setId(UUID.randomUUID());
        Order order = Order.builder().orderCode("ORD-1").user(customer).build();
        order.setId(UUID.randomUUID());
        SupportTicket ticket = SupportTicket.builder()
                .ticketCode("TK-1")
                .order(order)
                .customer(customer)
                .subject("Test")
                .description("Desc")
                .status(TicketStatus.OPEN)
                .build();
        ticket.setId(UUID.randomUUID());

        when(ticketRepository.findById(ticket.getId())).thenReturn(Optional.of(ticket));
        when(ticketRepository.save(any(SupportTicket.class))).thenAnswer(inv -> inv.getArgument(0));

        TicketResponse response = ticketService.updateTicket(
                ticket.getId(),
                new UpdateTicketRequest(TicketStatus.RESOLVED, "Đã đổi mới cho khách")
        );

        assertThat(response.status()).isEqualTo(TicketStatus.RESOLVED);
        assertThat(response.resolvedAt()).isNotNull();
        assertThat(response.adminNote()).isEqualTo("Đã đổi mới cho khách");
        verify(eventPublisher).publishEvent(any(TicketUpdatedEvent.class));
    }
}
