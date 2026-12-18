package com.agribazaar.order;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface EnquiryRepository extends JpaRepository<Enquiry, Long> {
    List<Enquiry> findByCustomerIdOrderByCreatedAtDesc(Long customerId);
    List<Enquiry> findByFarmerIdOrderByCreatedAtDesc(Long farmerId);
    long countByFarmerIdAndStatus(Long farmerId, String status);
}
