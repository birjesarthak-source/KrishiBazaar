package com.agribazaar.voice;

import jakarta.persistence.*;
import java.time.Instant;

/**
 * Stores text-only multilingual voice/text assistant conversation turns.
 * Raw microphone audio is never persisted.
 */
@Entity
@Table(
        name = "assistant_conversations",
        indexes = {
                @Index(name = "idx_assistant_conv_user", columnList = "user_id"),
                @Index(name = "idx_assistant_conv_id", columnList = "conversation_id"),
                @Index(name = "idx_assistant_conv_created", columnList = "created_at")
        }
)
public class AssistantConversation {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "user_id")
    private Long userId;

    @Column(name = "conversation_id", nullable = false, length = 80)
    private String conversationId;

    @Column(name = "message", nullable = false, columnDefinition = "TEXT")
    private String message;

    @Column(name = "response", nullable = false, columnDefinition = "TEXT")
    private String response;

    @Column(name = "action", nullable = false, length = 60)
    private String action;

    @Column(name = "language", nullable = false, length = 10)
    private String language = "en-IN";

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    public Long getId() { return id; }
    public Long getUserId() { return userId; }
    public void setUserId(Long userId) { this.userId = userId; }
    public String getConversationId() { return conversationId; }
    public void setConversationId(String conversationId) { this.conversationId = conversationId; }
    public String getMessage() { return message; }
    public void setMessage(String message) { this.message = message; }
    public String getResponse() { return response; }
    public void setResponse(String response) { this.response = response; }
    public String getAction() { return action; }
    public void setAction(String action) { this.action = action; }
    public String getLanguage() { return language; }
    public void setLanguage(String language) { this.language = language; }
    public Instant getCreatedAt() { return createdAt; }
}
