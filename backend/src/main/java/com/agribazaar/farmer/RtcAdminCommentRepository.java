package com.agribazaar.farmer;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface RtcAdminCommentRepository extends JpaRepository<RtcAdminComment, Long> {
    List<RtcAdminComment> findByRtcVerificationIdOrderByCreatedAtDesc(Long rtcVerificationId);
}
