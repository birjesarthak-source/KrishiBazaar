package com.agribazaar.farmer;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface RtcVerificationRepository extends JpaRepository<RtcVerification, Long> {
    Optional<RtcVerification> findTopByFarmerIdOrderByVersionNoDesc(Long farmerId);
    List<RtcVerification> findByFarmerIdOrderByVersionNoDesc(Long farmerId);
    List<RtcVerification> findAllByOrderBySubmittedAtDesc();
    List<RtcVerification> findByStatusOrderBySubmittedAtDesc(String status);
}
