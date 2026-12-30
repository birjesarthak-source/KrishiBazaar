package com.agribazaar.farmer;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface RtcVerificationHistoryRepository extends JpaRepository<RtcVerificationHistory, Long> {
    List<RtcVerificationHistory> findByFarmerIdOrderByCreatedAtDesc(Long farmerId);
    List<RtcVerificationHistory> findByRtcVerificationIdOrderByCreatedAtDesc(Long rtcVerificationId);
}
