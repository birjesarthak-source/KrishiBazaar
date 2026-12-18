package com.agribazaar.crop;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;

public interface CropCategoryRepository extends JpaRepository<CropCategory, Long> {
    Optional<CropCategory> findByNameIgnoreCase(String name);
}
