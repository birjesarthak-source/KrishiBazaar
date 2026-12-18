package com.agribazaar.voice;

import jakarta.persistence.*;
import java.time.Instant;

/** Stores recognised text command metadata (never raw audio). */
@Entity
@Table(name = "voice_command_logs")
public class VoiceCommandLog {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "user_id")
    private Long userId;

    @Column(name = "user_role", nullable = false, length = 20)
    private String userRole = "GUEST";

    @Column(name = "transcript_text", nullable = false, length = 300)
    private String transcriptText;

    @Column(name = "matched_intent", nullable = false, length = 80)
    private String matchedIntent;

    @Column(nullable = false)
    private boolean executed = true;

    @Column(name = "language_code", nullable = false, length = 10)
    private String languageCode = "en-IN";

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    public Long getId() { return id; }
    public Long getUserId() { return userId; }
    public void setUserId(Long userId) { this.userId = userId; }
    public String getUserRole() { return userRole; }
    public void setUserRole(String userRole) { this.userRole = userRole; }
    public String getTranscriptText() { return transcriptText; }
    public void setTranscriptText(String transcriptText) { this.transcriptText = transcriptText; }
    public String getMatchedIntent() { return matchedIntent; }
    public void setMatchedIntent(String matchedIntent) { this.matchedIntent = matchedIntent; }
    public boolean isExecuted() { return executed; }
    public void setExecuted(boolean executed) { this.executed = executed; }
    public String getLanguageCode() { return languageCode; }
    public void setLanguageCode(String languageCode) { this.languageCode = languageCode; }
    public Instant getCreatedAt() { return createdAt; }
}
