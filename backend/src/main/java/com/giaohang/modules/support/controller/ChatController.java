package com.giaohang.modules.support.controller;

import com.giaohang.common.dto.ApiResponse;
import com.giaohang.common.dto.PageResponse;
import com.giaohang.modules.support.dto.request.SendChatMessageRequest;
import com.giaohang.modules.support.dto.request.SendMessageBodyRequest;
import com.giaohang.modules.support.dto.response.ChatMessageResponse;
import com.giaohang.modules.support.dto.response.ConversationResponse;
import com.giaohang.modules.support.service.ChatService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.security.Principal;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/chat")
@RequiredArgsConstructor
public class ChatController {

    private final ChatService chatService;

    @PostMapping("/conversations")
    public ApiResponse<ConversationResponse> getOrCreateOpenConversation(Authentication authentication) {
        return ApiResponse.ok(chatService.getOrCreateOpenConversation(authentication.getName()));
    }

    @GetMapping("/conversations")
    @PreAuthorize("hasRole('ADMIN')")
    public ApiResponse<List<ConversationResponse>> getAllConversations() {
        return ApiResponse.ok(chatService.getAllConversations());
    }

    @GetMapping("/conversations/{conversationId}/messages")
    public ApiResponse<PageResponse<ChatMessageResponse>> getMessages(
            @PathVariable UUID conversationId,
            Authentication authentication,
            @PageableDefault(size = 50) Pageable pageable
    ) {
        return ApiResponse.ok(chatService.getMessages(conversationId, authentication.getName(), pageable));
    }

    @PostMapping("/conversations/{conversationId}/messages")
    public ResponseEntity<ApiResponse<ChatMessageResponse>> sendMessageRest(
            @PathVariable UUID conversationId,
            Authentication authentication,
            @Valid @RequestBody SendMessageBodyRequest request
    ) {
        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(ApiResponse.ok(
                        chatService.sendMessage(conversationId, authentication.getName(), request.content())
                ));
    }

    @PatchMapping("/conversations/{conversationId}/close")
    @PreAuthorize("hasRole('ADMIN')")
    public ApiResponse<ConversationResponse> closeConversation(
            @PathVariable UUID conversationId,
            Authentication authentication
    ) {
        return ApiResponse.ok(
                "Đã đóng cuộc hội thoại",
                chatService.closeConversation(conversationId, authentication.getName())
        );
    }

    @MessageMapping("/chat.send")
    public void sendMessageWs(@Valid @Payload SendChatMessageRequest request, Principal principal) {
        if (principal == null) {
            return;
        }
        chatService.sendMessage(request.conversationId(), principal.getName(), request.content());
    }
}
