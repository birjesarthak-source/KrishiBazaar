package com.agribazaar.order;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface NegotiationEventRepository extends JpaRepository<NegotiationEvent, Long> {
    List<NegotiationEvent> findByEnquiryIdOrderByCreatedAtAsc(Long enquiryId);
}
