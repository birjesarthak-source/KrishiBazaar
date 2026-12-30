package com.agribazaar.farmer;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "rtc_verification")
public class RtcVerification {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "farmer_id", nullable = false)
    private Long farmerId;

    @Column(name = "user_id", nullable = false)
    private Long userId;

    @Column(name = "document_url", nullable = false, length = 500)
    private String documentUrl;

    @Column(name = "file_name", nullable = false, length = 255)
    private String fileName;

    @Column(name = "mime_type", length = 100)
    private String mimeType;

    @Column(name = "file_size_bytes")
    private Long fileSizeBytes;

    @Column(name = "ocr_raw_text", columnDefinition = "TEXT")
    private String ocrRawText;

    @Column(name = "ocr_extracted_json", columnDefinition = "TEXT")
    private String ocrExtractedJson;

    @Column(name = "farmer_confirmed_json", columnDefinition = "TEXT")
    private String farmerConfirmedJson;

    @Column(name = "farmer_name", length = 150)
    private String farmerName;

    @Column(name = "father_name", length = 150)
    private String fatherName;

    @Column(name = "rtc_number", length = 100)
    private String rtcNumber;

    @Column(name = "survey_number", length = 100)
    private String surveyNumber;

    @Column(name = "hissa_number", length = 60)
    private String hissaNumber;

    @Column(length = 120)
    private String village;

    @Column(length = 120)
    private String hobli;

    @Column(length = 120)
    private String taluk;

    @Column(length = 120)
    private String district;

    @Column(name = "land_extent", length = 120)
    private String landExtent;

    @Column(nullable = false, length = 30)
    private String status = "PENDING";

    @Column(name = "version_no", nullable = false)
    private int versionNo = 1;

    @Column(name = "admin_id")
    private Long adminId;

    @Column(name = "admin_comments", columnDefinition = "TEXT")
    private String adminComments;

    @Column(name = "rejection_reason", length = 255)
    private String rejectionReason;

    @Column(name = "submitted_at", nullable = false)
    private Instant submittedAt = Instant.now();

    @Column(name = "verified_at")
    private Instant verifiedAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt = Instant.now();

    @PreUpdate
    public void onUpdate() { this.updatedAt = Instant.now(); }

    public Long getId() { return id; }
    public Long getFarmerId() { return farmerId; }
    public void setFarmerId(Long farmerId) { this.farmerId = farmerId; }
    public Long getUserId() { return userId; }
    public void setUserId(Long userId) { this.userId = userId; }
    public String getDocumentUrl() { return documentUrl; }
    public void setDocumentUrl(String documentUrl) { this.documentUrl = documentUrl; }
    public String getFileName() { return fileName; }
    public void setFileName(String fileName) { this.fileName = fileName; }
    public String getMimeType() { return mimeType; }
    public void setMimeType(String mimeType) { this.mimeType = mimeType; }
    public Long getFileSizeBytes() { return fileSizeBytes; }
    public void setFileSizeBytes(Long fileSizeBytes) { this.fileSizeBytes = fileSizeBytes; }
    public String getOcrRawText() { return ocrRawText; }
    public void setOcrRawText(String ocrRawText) { this.ocrRawText = ocrRawText; }
    public String getOcrExtractedJson() { return ocrExtractedJson; }
    public void setOcrExtractedJson(String ocrExtractedJson) { this.ocrExtractedJson = ocrExtractedJson; }
    public String getFarmerConfirmedJson() { return farmerConfirmedJson; }
    public void setFarmerConfirmedJson(String farmerConfirmedJson) { this.farmerConfirmedJson = farmerConfirmedJson; }
    public String getFarmerName() { return farmerName; }
    public void setFarmerName(String farmerName) { this.farmerName = farmerName; }
    public String getFatherName() { return fatherName; }
    public void setFatherName(String fatherName) { this.fatherName = fatherName; }
    public String getRtcNumber() { return rtcNumber; }
    public void setRtcNumber(String rtcNumber) { this.rtcNumber = rtcNumber; }
    public String getSurveyNumber() { return surveyNumber; }
    public void setSurveyNumber(String surveyNumber) { this.surveyNumber = surveyNumber; }
    public String getHissaNumber() { return hissaNumber; }
    public void setHissaNumber(String hissaNumber) { this.hissaNumber = hissaNumber; }
    public String getVillage() { return village; }
    public void setVillage(String village) { this.village = village; }
    public String getHobli() { return hobli; }
    public void setHobli(String hobli) { this.hobli = hobli; }
    public String getTaluk() { return taluk; }
    public void setTaluk(String taluk) { this.taluk = taluk; }
    public String getDistrict() { return district; }
    public void setDistrict(String district) { this.district = district; }
    public String getLandExtent() { return landExtent; }
    public void setLandExtent(String landExtent) { this.landExtent = landExtent; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public int getVersionNo() { return versionNo; }
    public void setVersionNo(int versionNo) { this.versionNo = versionNo; }
    public Long getAdminId() { return adminId; }
    public void setAdminId(Long adminId) { this.adminId = adminId; }
    public String getAdminComments() { return adminComments; }
    public void setAdminComments(String adminComments) { this.adminComments = adminComments; }
    public String getRejectionReason() { return rejectionReason; }
    public void setRejectionReason(String rejectionReason) { this.rejectionReason = rejectionReason; }
    public Instant getSubmittedAt() { return submittedAt; }
    public void setSubmittedAt(Instant submittedAt) { this.submittedAt = submittedAt; }
    public Instant getVerifiedAt() { return verifiedAt; }
    public void setVerifiedAt(Instant verifiedAt) { this.verifiedAt = verifiedAt; }
    public Instant getUpdatedAt() { return updatedAt; }
}
