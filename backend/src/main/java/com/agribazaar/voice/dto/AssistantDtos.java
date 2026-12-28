package com.agribazaar.voice.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.Map;

public final class AssistantDtos {

    private AssistantDtos() {}

    public static class AssistantCommandRequest {
        @NotBlank(message = "Message must not be empty.")
        @Size(max = 500, message = "Message must be 500 characters or fewer.")
        private String message;

        @Pattern(
                regexp = "^(en-IN|hi-IN|kn-IN)$",
                message = "Unsupported language. Use en-IN, hi-IN, or kn-IN."
        )
        private String language = "en-IN";

        @Size(max = 80, message = "conversationId must be 80 characters or fewer.")
        private String conversationId;

        public String getMessage() { return message; }
        public void setMessage(String message) { this.message = message; }

        public String getLanguage() { return language; }
        public void setLanguage(String language) { this.language = language; }

        public String getConversationId() { return conversationId; }
        public void setConversationId(String conversationId) { this.conversationId = conversationId; }
    }

    public static class AssistantCommandResponse {
        private boolean success;
        private String language;
        private String response;
        private String action;
        private String conversationId;
        private String navigateTo;
        private Map<String, Object> payload;

        public AssistantCommandResponse() {}

        public AssistantCommandResponse(
                boolean success,
                String language,
                String response,
                String action,
                String conversationId,
                String navigateTo,
                Map<String, Object> payload
        ) {
            this.success = success;
            this.language = language;
            this.response = response;
            this.action = action;
            this.conversationId = conversationId;
            this.navigateTo = navigateTo;
            this.payload = payload;
        }

        public boolean isSuccess() { return success; }
        public String getLanguage() { return language; }
        public String getResponse() { return response; }
        public String getAction() { return action; }
        public String getConversationId() { return conversationId; }
        public String getNavigateTo() { return navigateTo; }
        public Map<String, Object> getPayload() { return payload; }
    }

    public static class ConversationTurnDto {
        private Long id;
        private String conversationId;
        private String message;
        private String response;
        private String action;
        private String language;
        private Instant createdAt;

        public ConversationTurnDto(
                Long id,
                String conversationId,
                String message,
                String response,
                String action,
                String language,
                Instant createdAt
        ) {
            this.id = id;
            this.conversationId = conversationId;
            this.message = message;
            this.response = response;
            this.action = action;
            this.language = language;
            this.createdAt = createdAt;
        }

        public Long getId() { return id; }
        public String getConversationId() { return conversationId; }
        public String getMessage() { return message; }
        public String getResponse() { return response; }
        public String getAction() { return action; }
        public String getLanguage() { return language; }
        public Instant getCreatedAt() { return createdAt; }
    }
}
