package com.giaohang.modules.support.service;

import com.giaohang.common.exception.AppException;
import com.giaohang.common.exception.ErrorCode;
import com.giaohang.modules.support.dto.response.ChatMessageResponse;
import com.giaohang.modules.support.dto.response.ConversationResponse;
import com.giaohang.modules.support.entity.ChatConversation;
import com.giaohang.modules.support.entity.ChatMessage;
import com.giaohang.modules.support.entity.ConversationStatus;
import com.giaohang.modules.support.repository.ChatConversationRepository;
import com.giaohang.modules.support.repository.ChatMessageRepository;
import com.giaohang.modules.user.entity.Role;
import com.giaohang.modules.user.entity.User;
import com.giaohang.modules.user.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.messaging.simp.SimpMessagingTemplate;

import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ChatServiceTest {

    @Mock
    private ChatConversationRepository conversationRepository;

    @Mock
    private ChatMessageRepository messageRepository;

    @Mock
    private UserRepository userRepository;

    @Mock
    private SimpMessagingTemplate messagingTemplate;

    @InjectMocks
    private ChatService chatService;

    private User sampleUser(String email, Role role) {
        User user = User.builder().email(email).fullName("User").password("hash").role(role).build();
        user.setId(UUID.randomUUID());
        return user;
    }

    @Test
    void getOrCreateOpenConversation_reusesExistingOpenConversation() {
        User customer = sampleUser("khach@giaohang.vn", Role.CUSTOMER);
        ChatConversation existing = ChatConversation.builder()
                .customer(customer)
                .status(ConversationStatus.OPEN)
                .build();
        existing.setId(UUID.randomUUID());

        when(userRepository.findByEmail("khach@giaohang.vn")).thenReturn(Optional.of(customer));
        when(conversationRepository.findFirstByCustomerIdAndStatusOrderByCreatedAtDesc(
                customer.getId(), ConversationStatus.OPEN
        )).thenReturn(Optional.of(existing));

        ConversationResponse response = chatService.getOrCreateOpenConversation("khach@giaohang.vn");

        assertThat(response.id()).isEqualTo(existing.getId());
        assertThat(response.status()).isEqualTo(ConversationStatus.OPEN);
    }

    @Test
    void sendMessage_persistsAndBroadcastsToConversationAndAdminTopics() {
        User customer = sampleUser("khach@giaohang.vn", Role.CUSTOMER);
        ChatConversation conversation = ChatConversation.builder()
                .customer(customer)
                .status(ConversationStatus.OPEN)
                .build();
        UUID convId = UUID.randomUUID();
        conversation.setId(convId);

        when(userRepository.findByEmail("khach@giaohang.vn")).thenReturn(Optional.of(customer));
        when(conversationRepository.findWithParticipantsById(convId)).thenReturn(Optional.of(conversation));
        when(messageRepository.save(any(ChatMessage.class))).thenAnswer(inv -> {
            ChatMessage m = inv.getArgument(0);
            m.setId(UUID.randomUUID());
            return m;
        });
        when(conversationRepository.save(any(ChatConversation.class))).thenAnswer(inv -> inv.getArgument(0));

        ChatMessageResponse response = chatService.sendMessage(convId, "khach@giaohang.vn", "Xin chào CSKH");

        assertThat(response.content()).isEqualTo("Xin chào CSKH");
        verify(messagingTemplate).convertAndSend(eq("/topic/conversations/" + convId), any(ChatMessageResponse.class));
        verify(messagingTemplate).convertAndSend(eq("/topic/admin/conversations"), any(ConversationResponse.class));
    }

    @Test
    void sendMessage_throwsWhenConversationClosed() {
        User customer = sampleUser("khach@giaohang.vn", Role.CUSTOMER);
        ChatConversation conversation = ChatConversation.builder()
                .customer(customer)
                .status(ConversationStatus.CLOSED)
                .build();
        UUID convId = UUID.randomUUID();
        conversation.setId(convId);

        when(userRepository.findByEmail("khach@giaohang.vn")).thenReturn(Optional.of(customer));
        when(conversationRepository.findWithParticipantsById(convId)).thenReturn(Optional.of(conversation));

        assertThatThrownBy(() -> chatService.sendMessage(convId, "khach@giaohang.vn", "Hello"))
                .isInstanceOf(AppException.class)
                .extracting(ex -> ((AppException) ex).getErrorCode())
                .isEqualTo(ErrorCode.CONVERSATION_CLOSED);
    }
}
