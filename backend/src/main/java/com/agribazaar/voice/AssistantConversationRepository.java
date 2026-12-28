package com.agribazaar.voice;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface AssistantConversationRepository extends JpaRepository<AssistantConversation, Long> {
    List<AssistantConversation> findTop30ByUserIdAndConversationIdOrderByCreatedAtAsc(Long userId, String conversationId);
    List<AssistantConversation> findTop20ByUserIdOrderByCreatedAtDesc(Long userId);
}
