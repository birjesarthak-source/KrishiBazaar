package com.agribazaar.crop;

import com.agribazaar.farmer.Farmer;
import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

/** Crop harvest listing uploaded by a farmer. */
@Entity
@Table(name = "crop_listings")
public class CropListing {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "farmer_id", nullable = false)
    private Farmer farmer;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "category_id", nullable = false)
    private CropCategory category;

    @Column(name = "crop_name", nullable = false, length = 120)
    private String cropName;

    @Column(length = 100)
    private String variety;

    @Column(name = "quantity_available", nullable = false, precision = 12, scale = 2)
    private BigDecimal quantityAvailable;

    @Column(nullable = false, length = 20)
    private String unit = "kg";

    @Column(name = "price_per_unit", nullable = false, precision = 12, scale = 2)
    private BigDecimal pricePerUnit;

    @Column(name = "harvest_date", nullable = false)
    private LocalDate harvestDate;

    @Column(name = "expected_availability_date")
    private LocalDate expectedAvailabilityDate;

    @Column(name = "cultivation_type", nullable = false, length = 20)
    private String cultivationType = "CONVENTIONAL";

    @Column(columnDefinition = "TEXT")
    private String description;

    @Column(name = "pickup_address", nullable = false, length = 255)
    private String pickupAddress;

    @Column(name = "contact_phone", nullable = false, length = 20)
    private String contactPhone;

    private Double latitude;
    private Double longitude;

    @Column(nullable = false, length = 20)
    private String status = "AVAILABLE";

    @Column(name = "quality_grade", length = 30)
    private String qualityGrade = "Grade A";

    @Column(name = "packaging_type", length = 40)
    private String packagingType = "Crate";

    @Column(name = "min_order_qty", precision = 12, scale = 2)
    private BigDecimal minOrderQty = BigDecimal.ONE;

    @Column(name = "shelf_life_days")
    private Integer shelfLifeDays;

    @Column(name = "moisture_percent", precision = 5, scale = 2)
    private BigDecimal moisturePercent;

    @Column(name = "is_demo_listing")
    private Boolean demoListing = false;

    @OneToMany(mappedBy = "cropListing", cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.EAGER)
    private List<CropMedia> media = new ArrayList<>();

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt = Instant.now();

    @PreUpdate
    public void onUpdate() {
        this.updatedAt = Instant.now();
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public Farmer getFarmer() { return farmer; }
    public void setFarmer(Farmer farmer) { this.farmer = farmer; }

    public CropCategory getCategory() { return category; }
    public void setCategory(CropCategory category) { this.category = category; }

    public String getCropName() { return cropName; }
    public void setCropName(String cropName) { this.cropName = cropName; }

    public String getVariety() { return variety; }
    public void setVariety(String variety) { this.variety = variety; }

    public BigDecimal getQuantityAvailable() { return quantityAvailable; }
    public void setQuantityAvailable(BigDecimal quantityAvailable) { this.quantityAvailable = quantityAvailable; }

    public String getUnit() { return unit; }
    public void setUnit(String unit) { this.unit = unit; }

    public BigDecimal getPricePerUnit() { return pricePerUnit; }
    public void setPricePerUnit(BigDecimal pricePerUnit) { this.pricePerUnit = pricePerUnit; }

    public LocalDate getHarvestDate() { return harvestDate; }
    public void setHarvestDate(LocalDate harvestDate) { this.harvestDate = harvestDate; }

    public LocalDate getExpectedAvailabilityDate() { return expectedAvailabilityDate; }
    public void setExpectedAvailabilityDate(LocalDate expectedAvailabilityDate) { this.expectedAvailabilityDate = expectedAvailabilityDate; }

    public String getCultivationType() { return cultivationType; }
    public void setCultivationType(String cultivationType) { this.cultivationType = cultivationType; }

    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }

    public String getPickupAddress() { return pickupAddress; }
    public void setPickupAddress(String pickupAddress) { this.pickupAddress = pickupAddress; }

    public String getContactPhone() { return contactPhone; }
    public void setContactPhone(String contactPhone) { this.contactPhone = contactPhone; }

    public Double getLatitude() { return latitude; }
    public void setLatitude(Double latitude) { this.latitude = latitude; }

    public Double getLongitude() { return longitude; }
    public void setLongitude(Double longitude) { this.longitude = longitude; }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }

    public String getQualityGrade() { return qualityGrade; }
    public void setQualityGrade(String qualityGrade) { this.qualityGrade = qualityGrade; }

    public String getPackagingType() { return packagingType; }
    public void setPackagingType(String packagingType) { this.packagingType = packagingType; }

    public BigDecimal getMinOrderQty() { return minOrderQty; }
    public void setMinOrderQty(BigDecimal minOrderQty) { this.minOrderQty = minOrderQty; }

    public Integer getShelfLifeDays() { return shelfLifeDays; }
    public void setShelfLifeDays(Integer shelfLifeDays) { this.shelfLifeDays = shelfLifeDays; }

    public BigDecimal getMoisturePercent() { return moisturePercent; }
    public void setMoisturePercent(BigDecimal moisturePercent) { this.moisturePercent = moisturePercent; }

    public boolean isDemoListing() { return Boolean.TRUE.equals(demoListing); }
    public void setDemoListing(Boolean demoListing) { this.demoListing = demoListing; }

    public List<CropMedia> getMedia() { return media; }
    public void setMedia(List<CropMedia> media) { this.media = media; }

    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
}
