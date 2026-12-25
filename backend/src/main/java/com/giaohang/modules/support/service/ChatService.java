package com.giaohang.modules.support.service;

import com.giaohang.common.dto.PageResponse;
import com.giaohang.common.exception.AppException;
import com.giaohang.common.exception.ErrorCode;
import com.giaohang.modules.notification.event.ChatMessageSentEvent;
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
import lombok.RequiredArgsConstructor;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class ChatService {

    private static final int PREVIEW_MAX_LENGTH = 120;

    private final ChatConversationRepository conversationRepository;
    private final ChatMessageRepository messageRepository;
    private final UserRepository userRepository;
    private final SimpMessagingTemplate messagingTemplate;
    private final ApplicationEventPublisher eventPublisher;

    @Transactional
    public ConversationResponse getOrCreateOpenConversation(String userEmail) {
        User customer = findUserByEmail(userEmail);
        ChatConversation conversation = conversationRepository
                .findFirstByCustomerIdAndStatusOrderByCreatedAtDesc(customer.getId(), ConversationStatus.OPEN)
                .orElseGet(() -> conversationRepository.save(
                        ChatConversation.builder()
                                .customer(customer)
                                .status(ConversationStatus.OPEN)
                                .build()
                ));
        return ConversationResponse.from(conversation);
    }

    @Transactional(readOnly = true)
    public List<ConversationResponse> getAllConversations() {
        return conversationRepository.findAllByOrderByLastMessageAtDescCreatedAtDesc().stream()
                .map(ConversationResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public PageResponse<ChatMessageResponse> getMessages(
            UUID conversationId,
            String requesterEmail,
            Pageable pageable
    ) {
        User requester = findUserByEmail(requesterEmail);
        ChatConversation conversation = findConversationById(conversationId);
        ensureParticipant(conversation, requester);

        Page<ChatMessageResponse> page = messageRepository
                .findByConversationIdOrderByCreatedAtAsc(conversationId, pageable)
                .map(ChatMessageResponse::from);
        return PageResponse.from(page);
    }

    @Transactional
    public ChatMessageResponse sendMessage(UUID conversationId, String senderEmail, String rawContent) {
        User sender = findUserByEmail(senderEmail);
        ChatConversation conversation = findConversationById(conversationId);
        ensureParticipant(conversation, sender);

        if (conversation.getStatus() == ConversationStatus.CLOSED) {
            throw new AppException(ErrorCode.CONVERSATION_CLOSED);
        }

        String content = rawContent.trim();
        ChatMessage saved = messageRepository.save(
                ChatMessage.builder()
                        .conversation(conversation)
                        .sender(sender)
                        .content(content)
                        .read(false)
                        .build()
        );

        conversation.setLastMessageAt(saved.getCreatedAt() != null ? saved.getCreatedAt() : Instant.now());
        conversation.setLastMessagePreview(
                content.length() > PREVIEW_MAX_LENGTH ? content.substring(0, PREVIEW_MAX_LENGTH) + "..." : content
        );
        if (sender.getRole() == Role.ADMIN && conversation.getAssignedAdmin() == null) {
            conversation.setAssignedAdmin(sender);
        }
        ChatConversation updatedConversation = conversationRepository.save(conversation);

        ChatMessageResponse response = ChatMessageResponse.from(saved);
        messagingTemplate.convertAndSend("/topic/conversations/" + conversationId, response);
        messagingTemplate.convertAndSend("/topic/admin/conversations", ConversationResponse.from(updatedConversation));

        eventPublisher.publishEvent(new ChatMessageSentEvent(
                updatedConversation.getId(),
                saved.getId(),
                sender.getId(),
                sender.getFullName(),
                sender.getRole(),
                updatedConversation.getCustomer().getId(),
                updatedConversation.getAssignedAdmin() != null ? updatedConversation.getAssignedAdmin().getId() : null,
                updatedConversation.getLastMessagePreview()
        ));
        return response;
    }

    @Transactional
    public ConversationResponse closeConversation(UUID conversationId, String adminEmail) {
        User admin = findUserByEmail(adminEmail);
        ChatConversation conversation = findConversationById(conversationId);
        conversation.setStatus(ConversationStatus.CLOSED);
        if (conversation.getAssignedAdmin() == null) {
            conversation.setAssignedAdmin(admin);
        }
        ConversationResponse response = ConversationResponse.from(conversationRepository.save(conversation));
        messagingTemplate.convertAndSend("/topic/admin/conversations", response);
        return response;
    }

    private ChatConversation findConversationById(UUID conversationId) {
        return conversationRepository.findWithParticipantsById(conversationId)
                .orElseThrow(() -> new AppException(ErrorCode.CONVERSATION_NOT_FOUND));
    }

    private void ensureParticipant(ChatConversation conversation, User user) {
        boolean isOwner = conversation.getCustomer().getId().equals(user.getId());
        boolean isAdmin = user.getRole() == Role.ADMIN;
        if (!isOwner && !isAdmin) {
            throw new AppException(ErrorCode.FORBIDDEN);
        }
    }

    private User findUserByEmail(String email) {
        return userRepository.findByEmail(email.toLowerCase())
                .orElseThrow(() -> new AppException(ErrorCode.RESOURCE_NOT_FOUND, "Không tìm thấy người dùng"));
    }
}
