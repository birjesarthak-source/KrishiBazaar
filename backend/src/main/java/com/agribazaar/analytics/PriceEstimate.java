package com.agribazaar.analytics;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;

@Entity
@Table(name = "price_estimates")
public class PriceEstimate {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Column(name = "commodity", nullable = false, length = 120)
    private String commodity;
    @Column(name = "variety", length = 120)
    private String variety;
    @Column(nullable = false, length = 80)
    private String state;
    @Column(length = 80)
    private String district;
    @Column(name = "market_name", nullable = false, length = 120)
    private String marketName;
    @Column(name = "estimated_price", nullable = false, precision = 12, scale = 2)
    private BigDecimal estimatedPrice;
    @Column(name = "minimum_price", precision = 12, scale = 2)
    private BigDecimal minimumPrice;
    @Column(name = "maximum_price", precision = 12, scale = 2)
    private BigDecimal maximumPrice;
    @Column(name = "confidence_score", nullable = false, precision = 5, scale = 2)
    private BigDecimal confidenceScore;
    @Column(name = "observation_count", nullable = false)
    private int observationCount;
    @Column(name = "independent_source_count", nullable = false)
    private int independentSourceCount;
    @Column(name = "calculation_method", nullable = false, length = 80)
    private String calculationMethod;
    @Column(name = "calculated_at", nullable = false)
    private Instant calculatedAt = Instant.now();

    public Long getId() { return id; }
    public String getCommodity() { return commodity; }
    public void setCommodity(String value) { commodity = value; }
    public String getVariety() { return variety; }
    public void setVariety(String value) { variety = value; }
    public String getState() { return state; }
    public void setState(String value) { state = value; }
    public String getDistrict() { return district; }
    public void setDistrict(String value) { district = value; }
    public String getMarketName() { return marketName; }
    public void setMarketName(String value) { marketName = value; }
    public BigDecimal getEstimatedPrice() { return estimatedPrice; }
    public void setEstimatedPrice(BigDecimal value) { estimatedPrice = value; }
    public BigDecimal getMinimumPrice() { return minimumPrice; }
    public void setMinimumPrice(BigDecimal value) { minimumPrice = value; }
    public BigDecimal getMaximumPrice() { return maximumPrice; }
    public void setMaximumPrice(BigDecimal value) { maximumPrice = value; }
    public BigDecimal getConfidenceScore() { return confidenceScore; }
    public void setConfidenceScore(BigDecimal value) { confidenceScore = value; }
    public int getObservationCount() { return observationCount; }
    public void setObservationCount(int value) { observationCount = value; }
    public int getIndependentSourceCount() { return independentSourceCount; }
    public void setIndependentSourceCount(int value) { independentSourceCount = value; }
    public String getCalculationMethod() { return calculationMethod; }
    public void setCalculationMethod(String value) { calculationMethod = value; }
    public Instant getCalculatedAt() { return calculatedAt; }
}
