package com.giaohang.modules.support.repository;

import com.giaohang.modules.support.entity.ChatConversation;
import com.giaohang.modules.support.entity.ConversationStatus;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface ChatConversationRepository extends JpaRepository<ChatConversation, UUID> {

    @EntityGraph(attributePaths = {"customer", "assignedAdmin"})
    Optional<ChatConversation> findFirstByCustomerIdAndStatusOrderByCreatedAtDesc(
            UUID customerId,
            ConversationStatus status
    );

    @EntityGraph(attributePaths = {"customer", "assignedAdmin"})
    Optional<ChatConversation> findWithParticipantsById(UUID id);

    @EntityGraph(attributePaths = {"customer", "assignedAdmin"})
    List<ChatConversation> findAllByOrderByLastMessageAtDescCreatedAtDesc();
}
