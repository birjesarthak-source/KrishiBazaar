package com.agribazaar.farmer;

import com.agribazaar.common.BadRequestException;
import com.agribazaar.common.FileStorageService;
import com.agribazaar.common.ResourceNotFoundException;
import com.agribazaar.order.Notification;
import com.agribazaar.order.NotificationRepository;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.time.Instant;
import java.util.*;

@Service
public class RtcService {

    private static final long MAX_BYTES = 5L * 1024 * 1024;
    private static final Set<String> ALLOWED_EXT = Set.of(".pdf", ".jpg", ".jpeg", ".png");

    private final FarmerRepository farmerRepository;
    private final RtcVerificationRepository rtcRepository;
    private final RtcVerificationHistoryRepository historyRepository;
    private final RtcAdminCommentRepository commentRepository;
    private final NotificationRepository notificationRepository;
    private final FileStorageService fileStorageService;
    private final ObjectMapper objectMapper;
    private final RtcOcrParser ocrParser = new RtcOcrParser();

    public RtcService(
            FarmerRepository farmerRepository,
            RtcVerificationRepository rtcRepository,
            RtcVerificationHistoryRepository historyRepository,
            RtcAdminCommentRepository commentRepository,
            NotificationRepository notificationRepository,
            FileStorageService fileStorageService,
            ObjectMapper objectMapper
    ) {
        this.farmerRepository = farmerRepository;
        this.rtcRepository = rtcRepository;
        this.historyRepository = historyRepository;
        this.commentRepository = commentRepository;
        this.notificationRepository = notificationRepository;
        this.fileStorageService = fileStorageService;
        this.objectMapper = objectMapper;
    }

    /**
     * Admin-only OCR field parsing. Parses Kannada/English RTC text into 10 structured fields,
     * marks missing fields explicitly without inventing values, and persists OCR metadata.
     */
    @Transactional
    public Map<String, Object> adminExtractOcrFields(Long id, String clientOcrText) {
        RtcVerification rtc = rtcRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("RTC application not found."));

        String rawText = clientOcrText != null ? clientOcrText.trim() : "";
        Map<String, String> extracted = ocrParser.extractFields(rawText);

        Map<String, String> normalized = new LinkedHashMap<>();
        Map<String, String> fieldConfidence = new LinkedHashMap<>();
        for (String key : List.of(
                "farmerName", "fatherName", "rtcNumber", "surveyNumber", "hissaNumber",
                "village", "hobli", "taluk", "district", "landExtent"
        )) {
            String val = extracted.getOrDefault(key, "").trim();
            normalized.put(key, val);
            fieldConfidence.put(key, val.isEmpty() ? "missing" : "extracted");
        }

        rtc.setOcrRawText(rawText);
        rtc.setOcrExtractedJson(toJson(normalized));
        rtcRepository.save(rtc);

        Map<String, Object> res = new LinkedHashMap<>();
        res.put("applicationId", rtc.getId());
        res.put("ocrRawText", rawText);
        res.put("extractedFields", normalized);
        res.put("fieldConfidence", fieldConfidence);
        return res;
    }

    @Transactional
    public RtcVerification submitApplication(Long userId, Map<String, Object> payload) {
        Farmer farmer = farmerRepository.findByUserId(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Farmer profile not found."));

        String documentUrl = str(payload.get("documentUrl"));
        String fileName = str(payload.get("fileName"));
        if (documentUrl.isBlank() || fileName.isBlank()) {
            throw new BadRequestException("Uploaded RTC document reference is required.");
        }

        int nextVersion = rtcRepository.findTopByFarmerIdOrderByVersionNoDesc(farmer.getId())
                .map(prev -> {
                    if ("PENDING".equals(prev.getStatus()) || "UNDER_REVIEW".equals(prev.getStatus())) {
                        throw new BadRequestException("An RTC verification application is already pending review.");
                    }
                    return prev.getVersionNo() + 1;
                })
                .orElse(1);

        RtcVerification rtc = new RtcVerification();
        rtc.setFarmerId(farmer.getId());
        rtc.setUserId(userId);
        rtc.setDocumentUrl(documentUrl);
        rtc.setFileName(fileName);
        rtc.setMimeType(str(payload.get("mimeType")));
        Object sz = payload.get("fileSizeBytes");
        if (sz instanceof Number n) rtc.setFileSizeBytes(n.longValue());
        // OCR is performed exclusively on the Admin Panel, never during farmer upload.
        rtc.setOcrRawText("");
        rtc.setOcrExtractedJson("{}");
        rtc.setFarmerConfirmedJson("{}");
        rtc.setFarmerName(farmer.getUser().getFullName());
        rtc.setVillage(farmer.getVillage());
        rtc.setDistrict(farmer.getDistrict());
        rtc.setStatus("PENDING");
        rtc.setVersionNo(nextVersion);
        rtc.setSubmittedAt(Instant.now());

        rtc = rtcRepository.save(rtc);

        farmer.setVerificationStatus("PENDING");
        farmer.setVerificationNotes("RTC document uploaded successfully. Awaiting admin verification.");
        farmerRepository.save(farmer);

        recordHistory(rtc, userId, "FARMER", "Uploaded RTC document v" + nextVersion + " awaiting admin verification");
        return rtc;
    }

    public Map<String, Object> getMyRtcStatus(Long userId) {
        Farmer farmer = farmerRepository.findByUserId(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Farmer profile not found."));
        Optional<RtcVerification> latestOpt = rtcRepository.findTopByFarmerIdOrderByVersionNoDesc(farmer.getId());
        List<RtcVerificationHistory> history = historyRepository.findByFarmerIdOrderByCreatedAtDesc(farmer.getId());

        String rawFarmerStatus = farmer.getVerificationStatus() == null ? "" : farmer.getVerificationStatus().trim().toUpperCase();
        String rtcStatus;
        if (latestOpt.isPresent()) {
            String appStatus = latestOpt.get().getStatus() == null ? "" : latestOpt.get().getStatus().trim().toUpperCase();
            if ("VERIFIED".equals(rawFarmerStatus) && ("VERIFIED".equals(appStatus) || "APPROVED".equals(appStatus))) {
                rtcStatus = "VERIFIED";
            } else if ("REJECTED".equals(appStatus) || "REJECTED".equals(rawFarmerStatus)) {
                rtcStatus = "REJECTED";
            } else if ("PENDING".equals(appStatus) || "UNDER_REVIEW".equals(appStatus)) {
                rtcStatus = "PENDING";
            } else {
                rtcStatus = "NOT_SUBMITTED";
            }
        } else if ("VERIFIED".equals(rawFarmerStatus)) {
            rtcStatus = "VERIFIED";
        } else if ("REJECTED".equals(rawFarmerStatus)) {
            rtcStatus = "REJECTED";
        } else {
            rtcStatus = "NOT_SUBMITTED";
        }

        // Redact OCR results from farmer-facing response
        Map<String, Object> safeLatest = null;
        if (latestOpt.isPresent()) {
            RtcVerification l = latestOpt.get();
            safeLatest = new LinkedHashMap<>();
            safeLatest.put("id", l.getId());
            safeLatest.put("farmerId", l.getFarmerId());
            safeLatest.put("documentUrl", l.getDocumentUrl());
            safeLatest.put("fileName", l.getFileName());
            safeLatest.put("mimeType", l.getMimeType());
            safeLatest.put("fileSizeBytes", l.getFileSizeBytes());
            safeLatest.put("status", rtcStatus);
            safeLatest.put("versionNo", l.getVersionNo());
            safeLatest.put("rejectionReason", l.getRejectionReason());
            safeLatest.put("adminComments", l.getAdminComments());
            safeLatest.put("submittedAt", l.getSubmittedAt());
            safeLatest.put("verifiedAt", l.getVerifiedAt());
        }

        Map<String, Object> res = new LinkedHashMap<>();
        res.put("farmerId", farmer.getId());
        res.put("rtcStatus", rtcStatus);
        res.put("canSell", "VERIFIED".equals(rtcStatus));
        res.put("farmerVerificationStatus", farmer.getVerificationStatus());
        res.put("latestApplication", safeLatest);
        res.put("history", history);
        return res;
    }

    public Map<String, Object> getAdminApplications(String statusFilter) {
        List<RtcVerification> all = rtcRepository.findAllByOrderBySubmittedAtDesc();
        long pending = all.stream().filter(a -> "PENDING".equalsIgnoreCase(a.getStatus()) || "UNDER_REVIEW".equalsIgnoreCase(a.getStatus())).count();
        long approved = all.stream().filter(a -> "APPROVED".equalsIgnoreCase(a.getStatus()) || "VERIFIED".equalsIgnoreCase(a.getStatus())).count();
        long rejected = all.stream().filter(a -> "REJECTED".equalsIgnoreCase(a.getStatus())).count();

        List<RtcVerification> filtered;
        if (statusFilter == null || statusFilter.isBlank() || "ALL".equalsIgnoreCase(statusFilter)) {
            filtered = all;
        } else if ("VERIFIED".equalsIgnoreCase(statusFilter) || "APPROVED".equalsIgnoreCase(statusFilter)) {
            filtered = all.stream().filter(a -> "VERIFIED".equalsIgnoreCase(a.getStatus()) || "APPROVED".equalsIgnoreCase(a.getStatus())).toList();
        } else {
            filtered = all.stream().filter(a -> a.getStatus().equalsIgnoreCase(statusFilter.trim())).toList();
        }

        Map<String, Object> res = new LinkedHashMap<>();
        res.put("counts", Map.of(
                "total", all.size(),
                "pending", pending,
                "approved", approved,
                "rejected", rejected
        ));
        res.put("applications", filtered);
        return res;
    }

    public Map<String, Object> getAdminApplicationDetails(Long id) {
        RtcVerification rtc = rtcRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("RTC application not found."));
        List<RtcVerificationHistory> history = historyRepository.findByRtcVerificationIdOrderByCreatedAtDesc(id);
        List<RtcAdminComment> comments = commentRepository.findByRtcVerificationIdOrderByCreatedAtDesc(id);

        Map<String, Object> res = new LinkedHashMap<>();
        res.put("application", rtc);
        res.put("history", history);
        res.put("adminComments", comments);
        return res;
    }

    @Transactional
    public RtcVerification approveApplication(Long id, Long adminUserId, String comments, Map<String, Object> verifiedFields) {
        RtcVerification rtc = rtcRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("RTC application not found."));
        if (verifiedFields != null && !verifiedFields.isEmpty()) {
            rtc.setFarmerName(defaultBlank(str(verifiedFields.get("farmerName")), rtc.getFarmerName()));
            rtc.setFatherName(str(verifiedFields.get("fatherName")));
            rtc.setRtcNumber(str(verifiedFields.get("rtcNumber")));
            rtc.setSurveyNumber(str(verifiedFields.get("surveyNumber")));
            rtc.setHissaNumber(str(verifiedFields.get("hissaNumber")));
            rtc.setVillage(defaultBlank(str(verifiedFields.get("village")), rtc.getVillage()));
            rtc.setHobli(str(verifiedFields.get("hobli")));
            rtc.setTaluk(str(verifiedFields.get("taluk")));
            rtc.setDistrict(defaultBlank(str(verifiedFields.get("district")), rtc.getDistrict()));
            rtc.setLandExtent(str(verifiedFields.get("landExtent")));
            rtc.setFarmerConfirmedJson(toJson(verifiedFields));
        }
        String note = (comments != null && !comments.isBlank()) ? comments.trim() : "RTC verified and approved by Admin.";
        rtc.setStatus("VERIFIED");
        rtc.setAdminId(adminUserId);
        rtc.setAdminComments(note);
        rtc.setRejectionReason(null);
        rtc.setVerifiedAt(Instant.now());
        rtc = rtcRepository.save(rtc);

        Farmer farmer = farmerRepository.findById(rtc.getFarmerId())
                .orElseThrow(() -> new ResourceNotFoundException("Farmer not found."));
        farmer.setVerificationStatus("VERIFIED");
        farmer.setVerificationNotes(note);
        farmerRepository.save(farmer);

        saveAdminComment(id, adminUserId, "VERIFIED", null, note);
        recordHistory(rtc, adminUserId, "ADMIN", note);
        notifyFarmer(rtc.getUserId(), "RTC_APPROVED", "RTC Verification Approved",
                "Your RTC has been successfully verified. You can now sell your crops on KrishiBazaar.", rtc.getId());
        return rtc;
    }

    @Transactional
    public RtcVerification rejectApplication(Long id, Long adminUserId, String rejectionReason, String comments) {
        if ((rejectionReason == null || rejectionReason.isBlank()) && (comments == null || comments.isBlank())) {
            throw new BadRequestException("A mandatory rejection reason or comment is required when rejecting an RTC.");
        }
        RtcVerification rtc = rtcRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("RTC application not found."));
        String reason = rejectionReason != null && !rejectionReason.isBlank() ? rejectionReason.trim() : comments.trim();
        String note = comments != null && !comments.isBlank() ? comments.trim() : reason;

        rtc.setStatus("REJECTED");
        rtc.setAdminId(adminUserId);
        rtc.setRejectionReason(reason);
        rtc.setAdminComments(note);
        rtc.setVerifiedAt(Instant.now());
        rtc = rtcRepository.save(rtc);

        Farmer farmer = farmerRepository.findById(rtc.getFarmerId())
                .orElseThrow(() -> new ResourceNotFoundException("Farmer not found."));
        farmer.setVerificationStatus("REJECTED");
        farmer.setVerificationNotes("Rejected: " + reason + (note.equals(reason) ? "" : " — " + note));
        farmerRepository.save(farmer);

        saveAdminComment(id, adminUserId, "REJECTED", reason, note);
        recordHistory(rtc, adminUserId, "ADMIN", "Rejected: " + reason);
        notifyFarmer(rtc.getUserId(), "RTC_REJECTED", "RTC Verification Rejected",
                "Your RTC document was rejected: " + reason + ". Please reupload a clear document.", rtc.getId());
        return rtc;
    }

    private void validateFile(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new BadRequestException("Please select an RTC image or PDF file.");
        }
        if (file.getSize() > MAX_BYTES) {
            throw new BadRequestException("RTC document exceeds the 5 MB size limit.");
        }
        String name = (file.getOriginalFilename() != null ? file.getOriginalFilename() : "").toLowerCase(Locale.ROOT);
        int idx = name.lastIndexOf('.');
        String ext = idx >= 0 ? name.substring(idx) : "";
        if (!ALLOWED_EXT.contains(ext)) {
            throw new BadRequestException("Unsupported file type. Upload JPG, JPEG, PNG, or PDF.");
        }
    }

    private void recordHistory(RtcVerification rtc, Long actorUserId, String role, String comments) {
        RtcVerificationHistory h = new RtcVerificationHistory();
        h.setRtcVerificationId(rtc.getId());
        h.setFarmerId(rtc.getFarmerId());
        h.setVersionNo(rtc.getVersionNo());
        h.setStatus(rtc.getStatus());
        h.setDocumentUrl(rtc.getDocumentUrl());
        h.setOcrExtractedJson(rtc.getOcrExtractedJson());
        h.setFarmerConfirmedJson(rtc.getFarmerConfirmedJson());
        h.setActorUserId(actorUserId);
        h.setActorRole(role);
        h.setComments(comments);
        historyRepository.save(h);
    }

    private void saveAdminComment(Long rtcId, Long adminId, String decision, String reason, String comment) {
        RtcAdminComment c = new RtcAdminComment();
        c.setRtcVerificationId(rtcId);
        c.setAdminUserId(adminId);
        c.setDecision(decision);
        c.setReasonCode(reason);
        c.setComment(comment);
        commentRepository.save(c);
    }

    private void notifyFarmer(Long userId, String type, String title, String msg, Long refId) {
        Notification n = new Notification();
        n.setUserId(userId);
        n.setType(type);
        n.setTitle(title);
        n.setMessage(msg);
        n.setReferenceId(refId);
        notificationRepository.save(n);
    }

    private String toJson(Object obj) {
        try {
            return obj == null ? "{}" : objectMapper.writeValueAsString(obj);
        } catch (Exception e) {
            return "{}";
        }
    }

    private String str(Object o) {
        return o == null ? "" : o.toString().trim();
    }

    private String defaultBlank(String a, String b) {
        return (a != null && !a.isBlank()) ? a : (b != null ? b : "");
    }
}
