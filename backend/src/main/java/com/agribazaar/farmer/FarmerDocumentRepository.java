package com.agribazaar.farmer;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface FarmerDocumentRepository extends JpaRepository<FarmerDocument, Long> {
    List<FarmerDocument> findByFarmerIdOrderByUploadedAtDesc(Long farmerId);
}
