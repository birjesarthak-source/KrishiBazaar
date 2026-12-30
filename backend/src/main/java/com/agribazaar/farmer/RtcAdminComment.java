package com.agribazaar.farmer;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "rtc_admin_comments")
public class RtcAdminComment {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "rtc_verification_id", nullable = false)
    private Long rtcVerificationId;

    @Column(name = "admin_user_id", nullable = false)
    private Long adminUserId;

    @Column(nullable = false, length = 30)
    private String decision;

    @Column(name = "reason_code", length = 120)
    private String reasonCode;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String comment;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    public Long getId() { return id; }
    public Long getRtcVerificationId() { return rtcVerificationId; }
    public void setRtcVerificationId(Long rtcVerificationId) { this.rtcVerificationId = rtcVerificationId; }
    public Long getAdminUserId() { return adminUserId; }
    public void setAdminUserId(Long adminUserId) { this.adminUserId = adminUserId; }
    public String getDecision() { return decision; }
    public void setDecision(String decision) { this.decision = decision; }
    public String getReasonCode() { return reasonCode; }
    public void setReasonCode(String reasonCode) { this.reasonCode = reasonCode; }
    public String getComment() { return comment; }
    public void setComment(String comment) { this.comment = comment; }
    public Instant getCreatedAt() { return createdAt; }
}
