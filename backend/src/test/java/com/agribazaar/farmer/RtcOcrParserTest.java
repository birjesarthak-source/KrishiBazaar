package com.agribazaar.farmer;

import com.agribazaar.common.BadRequestException;
import com.agribazaar.order.Notification;
import com.agribazaar.order.NotificationRepository;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

import java.util.Map;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class RtcOcrParserTest {

    private final RtcOcrParser parser = new RtcOcrParser();

    @Test
    void extractsEnglishRtcFieldsWithoutFabricatingMissingOnes() {
        String sample = """
                Government of Karnataka - Bhoomi RTC
                District: Hassan
                Taluk: Arsikere
                Hobli: Kasaba
                Village: Rampura
                Survey No: 125/2
                Hissa No: 2
                RTC No: BHM-2026-4491
                Khatedar: Ravi Kumar
                Father: Basavaraju
                Extent: 2.15 Acre
                """;

        Map<String, String> fields = parser.extractFields(sample);

        assertEquals("Hassan", fields.get("district"));
        assertEquals("Arsikere", fields.get("taluk"));
        assertEquals("Kasaba", fields.get("hobli"));
        assertEquals("Rampura", fields.get("village"));
        assertEquals("125/2", fields.get("surveyNumber"));
        assertEquals("2", fields.get("hissaNumber"));
        assertEquals("BHM-2026-4491", fields.get("rtcNumber"));
        assertEquals("Ravi Kumar", fields.get("farmerName"));
        assertEquals("Basavaraju", fields.get("fatherName"));
        assertEquals("2.15 Acre", fields.get("landExtent"));
    }

    @Test
    void extractsKannadaRtcFieldsAndLeavesUnreadableBlank() {
        String sample = """
                ಕರ್ನಾಟಕ ಸರ್ಕಾರ - ಪಹಣಿ
                ಜಿಲ್ಲೆ: ಮಂಡ್ಯ
                ತಾಲೂಕು: ಮದ್ದೂರು
                ಗ್ರಾಮ: ಕೆಸ್ತೂರು
                ಸರ್ವೆ ನಂ: 84/1
                """;

        Map<String, String> fields = parser.extractFields(sample);

        assertEquals("ಮಂಡ್ಯ", fields.get("district"));
        assertEquals("ಮದ್ದೂರು", fields.get("taluk"));
        assertEquals("ಕೆಸ್ತೂರು", fields.get("village"));
        assertEquals("84/1", fields.get("surveyNumber"));
        assertEquals("", fields.get("hobli"));
        assertEquals("", fields.get("farmerName"));
        assertEquals("", fields.get("landExtent"));
    }

    @Test
    void emptyInputProducesBlankFieldsWithoutFabrication() {
        Map<String, String> fields = parser.extractFields(null);
        assertEquals(10, fields.size());
        assertTrue(fields.values().stream().allMatch(String::isEmpty));
    }

    @Test
    void rejectApplicationRequiresMandatoryReasonOrComments() {
        FarmerRepository farmerRepo = mock(FarmerRepository.class);
        RtcVerificationRepository rtcRepo = mock(RtcVerificationRepository.class);
        RtcVerificationHistoryRepository historyRepo = mock(RtcVerificationHistoryRepository.class);
        RtcAdminCommentRepository commentRepo = mock(RtcAdminCommentRepository.class);
        NotificationRepository notifRepo = mock(NotificationRepository.class);

        RtcService service = new RtcService(
                farmerRepo, rtcRepo, historyRepo, commentRepo, notifRepo, null, new ObjectMapper()
        );

        assertThrows(BadRequestException.class, () -> service.rejectApplication(1L, 99L, "  ", ""));
        verifyNoInteractions(rtcRepo);
    }

    @Test
    void approveAndRejectUpdateStatusesAndNotifyFarmer() {
        FarmerRepository farmerRepo = mock(FarmerRepository.class);
        RtcVerificationRepository rtcRepo = mock(RtcVerificationRepository.class);
        RtcVerificationHistoryRepository historyRepo = mock(RtcVerificationHistoryRepository.class);
        RtcAdminCommentRepository commentRepo = mock(RtcAdminCommentRepository.class);
        NotificationRepository notifRepo = mock(NotificationRepository.class);

        RtcVerification rtc = new RtcVerification();
        ReflectionTestUtils.setField(rtc, "id", 10L);
        rtc.setFarmerId(5L);
        rtc.setUserId(50L);
        rtc.setVersionNo(1);
        rtc.setStatus("PENDING");
        rtc.setDocumentUrl("/uploads/rtc/doc.jpg");

        Farmer farmer = new Farmer();
        farmer.setId(5L);

        when(rtcRepo.findById(10L)).thenReturn(Optional.of(rtc));
        when(rtcRepo.save(any())).thenAnswer(inv -> inv.getArgument(0));
        when(farmerRepo.findById(5L)).thenReturn(Optional.of(farmer));
        when(farmerRepo.save(any())).thenAnswer(inv -> inv.getArgument(0));

        RtcService service = new RtcService(
                farmerRepo, rtcRepo, historyRepo, commentRepo, notifRepo, null, new ObjectMapper()
        );

        RtcVerification rejected = service.rejectApplication(10L, 99L, "Document image is blurry.", "Please reupload clearly.");
        assertEquals("REJECTED", rejected.getStatus());
        assertEquals("REJECTED", farmer.getVerificationStatus());
        assertEquals("Document image is blurry.", rejected.getRejectionReason());
        verify(notifRepo, times(1)).save(any(Notification.class));
        verify(historyRepo, times(1)).save(any(RtcVerificationHistory.class));
        verify(commentRepo, times(1)).save(any(RtcAdminComment.class));
    }
}
