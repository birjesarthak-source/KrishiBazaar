package com.agribazaar.farmer;

import jakarta.persistence.*;
import java.time.Instant;

/**
 * Stores metadata and preliminary validation results for supporting farmer documents.
 * Never exposed through public crop endpoints.
 */
@Entity
@Table(name = "farmer_documents")
public class FarmerDocument {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "farmer_id", nullable = false)
    private Farmer farmer;

    @Column(name = "document_type", nullable = false, length = 50)
    private String documentType;

    @Column(name = "document_number_masked", length = 60)
    private String documentNumberMasked;

    @Column(name = "file_name", nullable = false, length = 200)
    private String fileName;

    @Column(name = "file_path", nullable = false, length = 255)
    private String filePath;

    @Column(name = "file_size_bytes", nullable = false)
    private long fileSizeBytes;

    @Column(name = "mime_type", nullable = false, length = 80)
    private String mimeType;

    @Column(name = "format_check_passed", nullable = false)
    private boolean formatCheckPassed;

    @Column(name = "details_matched", nullable = false)
    private boolean detailsMatched;

    @Column(name = "verification_status", nullable = false, length = 40)
    private String verificationStatus = "PENDING_VERIFICATION";

    @Column(name = "check_summary", length = 500)
    private String checkSummary;

    @Column(name = "uploaded_at", nullable = false, updatable = false)
    private Instant uploadedAt = Instant.now();

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public Farmer getFarmer() { return farmer; }
    public void setFarmer(Farmer farmer) { this.farmer = farmer; }

    public String getDocumentType() { return documentType; }
    public void setDocumentType(String documentType) { this.documentType = documentType; }

    public String getDocumentNumberMasked() { return documentNumberMasked; }
    public void setDocumentNumberMasked(String documentNumberMasked) { this.documentNumberMasked = documentNumberMasked; }

    public String getFileName() { return fileName; }
    public void setFileName(String fileName) { this.fileName = fileName; }

    public String getFilePath() { return filePath; }
    public void setFilePath(String filePath) { this.filePath = filePath; }

    public long getFileSizeBytes() { return fileSizeBytes; }
    public void setFileSizeBytes(long fileSizeBytes) { this.fileSizeBytes = fileSizeBytes; }

    public String getMimeType() { return mimeType; }
    public void setMimeType(String mimeType) { this.mimeType = mimeType; }

    public boolean isFormatCheckPassed() { return formatCheckPassed; }
    public void setFormatCheckPassed(boolean formatCheckPassed) { this.formatCheckPassed = formatCheckPassed; }

    public boolean isDetailsMatched() { return detailsMatched; }
    public void setDetailsMatched(boolean detailsMatched) { this.detailsMatched = detailsMatched; }

    public String getVerificationStatus() { return verificationStatus; }
    public void setVerificationStatus(String verificationStatus) { this.verificationStatus = verificationStatus; }

    public String getCheckSummary() { return checkSummary; }
    public void setCheckSummary(String checkSummary) { this.checkSummary = checkSummary; }

    public Instant getUploadedAt() { return uploadedAt; }
}
