package com.agribazaar.farmer;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "rtc_verification_history")
public class RtcVerificationHistory {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "rtc_verification_id", nullable = false)
    private Long rtcVerificationId;

    @Column(name = "farmer_id", nullable = false)
    private Long farmerId;

    @Column(name = "version_no", nullable = false)
    private int versionNo;

    @Column(nullable = false, length = 30)
    private String status;

    @Column(name = "document_url", nullable = false, length = 500)
    private String documentUrl;

    @Column(name = "ocr_extracted_json", columnDefinition = "TEXT")
    private String ocrExtractedJson;

    @Column(name = "farmer_confirmed_json", columnDefinition = "TEXT")
    private String farmerConfirmedJson;

    @Column(name = "actor_user_id")
    private Long actorUserId;

    @Column(name = "actor_role", nullable = false, length = 30)
    private String actorRole;

    @Column(columnDefinition = "TEXT")
    private String comments;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    public Long getId() { return id; }
    public Long getRtcVerificationId() { return rtcVerificationId; }
    public void setRtcVerificationId(Long rtcVerificationId) { this.rtcVerificationId = rtcVerificationId; }
    public Long getFarmerId() { return farmerId; }
    public void setFarmerId(Long farmerId) { this.farmerId = farmerId; }
    public int getVersionNo() { return versionNo; }
    public void setVersionNo(int versionNo) { this.versionNo = versionNo; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public String getDocumentUrl() { return documentUrl; }
    public void setDocumentUrl(String documentUrl) { this.documentUrl = documentUrl; }
    public String getOcrExtractedJson() { return ocrExtractedJson; }
    public void setOcrExtractedJson(String ocrExtractedJson) { this.ocrExtractedJson = ocrExtractedJson; }
    public String getFarmerConfirmedJson() { return farmerConfirmedJson; }
    public void setFarmerConfirmedJson(String farmerConfirmedJson) { this.farmerConfirmedJson = farmerConfirmedJson; }
    public Long getActorUserId() { return actorUserId; }
    public void setActorUserId(Long actorUserId) { this.actorUserId = actorUserId; }
    public String getActorRole() { return actorRole; }
    public void setActorRole(String actorRole) { this.actorRole = actorRole; }
    public String getComments() { return comments; }
    public void setComments(String comments) { this.comments = comments; }
    public Instant getCreatedAt() { return createdAt; }
}
