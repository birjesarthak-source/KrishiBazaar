package com.agribazaar.analytics;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;

/**
 * Stores regional crop price records.
 * `isDemoData` and `dataSource` explicitly distinguish demonstration datasets from live feeds.
 */
@Entity
@Table(name = "market_prices")
public class MarketPrice {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "crop_name", nullable = false, length = 120)
    private String cropName;

    @Column(name = "market_name", nullable = false, length = 120)
    private String marketName;

    @Column(nullable = false, length = 80)
    private String state;

    @Column(name = "min_price", nullable = false, precision = 12, scale = 2)
    private BigDecimal minPrice;

    @Column(name = "max_price", nullable = false, precision = 12, scale = 2)
    private BigDecimal maxPrice;

    @Column(name = "avg_price", nullable = false, precision = 12, scale = 2)
    private BigDecimal avgPrice;

    @Column(nullable = false, length = 20)
    private String unit = "quintal";

    @Column(name = "price_date", nullable = false)
    private LocalDate priceDate;

    @Column(name = "data_source", nullable = false, length = 150)
    private String dataSource;

    @Column(name = "is_demo_data", nullable = false)
    private boolean demoData = true;

    @Column(name = "last_updated", nullable = false)
    private Instant lastUpdated = Instant.now();

    @Column(name = "variety", length = 120)
    private String variety;

    @Column(name = "grade", length = 60)
    private String grade;

    @Column(name = "district", length = 80)
    private String district;

    @Column(name = "arrival_quantity", precision = 12, scale = 2)
    private BigDecimal arrivalQuantity;

    @Column(name = "source_record_id", length = 160)
    private String sourceRecordId;

    @Column(name = "retrieved_at")
    private Instant retrievedAt;

    @Column(name = "source_id")
    private Long sourceId;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getCropName() { return cropName; }
    public void setCropName(String cropName) { this.cropName = cropName; }

    public String getMarketName() { return marketName; }
    public void setMarketName(String marketName) { this.marketName = marketName; }

    public String getState() { return state; }
    public void setState(String state) { this.state = state; }

    public BigDecimal getMinPrice() { return minPrice; }
    public void setMinPrice(BigDecimal minPrice) { this.minPrice = minPrice; }

    public BigDecimal getMaxPrice() { return maxPrice; }
    public void setMaxPrice(BigDecimal maxPrice) { this.maxPrice = maxPrice; }

    public BigDecimal getAvgPrice() { return avgPrice; }
    public void setAvgPrice(BigDecimal avgPrice) { this.avgPrice = avgPrice; }

    public String getUnit() { return unit; }
    public void setUnit(String unit) { this.unit = unit; }

    public LocalDate getPriceDate() { return priceDate; }
    public void setPriceDate(LocalDate priceDate) { this.priceDate = priceDate; }

    public String getDataSource() { return dataSource; }
    public void setDataSource(String dataSource) { this.dataSource = dataSource; }

    public boolean isDemoData() { return demoData; }
    public void setDemoData(boolean demoData) { this.demoData = demoData; }

    public Instant getLastUpdated() { return lastUpdated; }
    public void setLastUpdated(Instant lastUpdated) { this.lastUpdated = lastUpdated; }

    public String getVariety() { return variety; }
    public void setVariety(String variety) { this.variety = variety; }

    public String getGrade() { return grade; }
    public void setGrade(String grade) { this.grade = grade; }

    public String getDistrict() { return district; }
    public void setDistrict(String district) { this.district = district; }

    public BigDecimal getArrivalQuantity() { return arrivalQuantity; }
    public void setArrivalQuantity(BigDecimal arrivalQuantity) { this.arrivalQuantity = arrivalQuantity; }

    public String getSourceRecordId() { return sourceRecordId; }
    public void setSourceRecordId(String sourceRecordId) { this.sourceRecordId = sourceRecordId; }

    public Instant getRetrievedAt() { return retrievedAt; }
    public void setRetrievedAt(Instant retrievedAt) { this.retrievedAt = retrievedAt; }

    public Long getSourceId() { return sourceId; }
    public void setSourceId(Long sourceId) { this.sourceId = sourceId; }
}
