package com.agribazaar.analytics;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;

/**
 * Tracks crop demand signals (searches, enquiries, orders) separately from estimated seasonal baselines.
 */
@Entity
@Table(name = "crop_demand")
public class CropDemand {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "crop_name", nullable = false, length = 120)
    private String cropName;

    @Column(nullable = false, length = 80)
    private String state;

    @Column(name = "search_count", nullable = false)
    private long searchCount = 0;

    @Column(name = "enquiry_count", nullable = false)
    private long enquiryCount = 0;

    @Column(name = "order_quantity_total", nullable = false, precision = 14, scale = 2)
    private BigDecimal orderQuantityTotal = BigDecimal.ZERO;

    @Column(name = "estimated_seasonal_demand_score", nullable = false)
    private int estimatedSeasonalDemandScore = 50;

    @Column(name = "period_label", nullable = false, length = 40)
    private String periodLabel;

    @Column(name = "is_estimated_baseline", nullable = false)
    private boolean estimatedBaseline = false;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt = Instant.now();

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getCropName() { return cropName; }
    public void setCropName(String cropName) { this.cropName = cropName; }

    public String getState() { return state; }
    public void setState(String state) { this.state = state; }

    public long getSearchCount() { return searchCount; }
    public void setSearchCount(long searchCount) { this.searchCount = searchCount; }

    public long getEnquiryCount() { return enquiryCount; }
    public void setEnquiryCount(long enquiryCount) { this.enquiryCount = enquiryCount; }

    public BigDecimal getOrderQuantityTotal() { return orderQuantityTotal; }
    public void setOrderQuantityTotal(BigDecimal orderQuantityTotal) { this.orderQuantityTotal = orderQuantityTotal; }

    public int getEstimatedSeasonalDemandScore() { return estimatedSeasonalDemandScore; }
    public void setEstimatedSeasonalDemandScore(int estimatedSeasonalDemandScore) { this.estimatedSeasonalDemandScore = estimatedSeasonalDemandScore; }

    public String getPeriodLabel() { return periodLabel; }
    public void setPeriodLabel(String periodLabel) { this.periodLabel = periodLabel; }

    public boolean isEstimatedBaseline() { return estimatedBaseline; }
    public void setEstimatedBaseline(boolean estimatedBaseline) { this.estimatedBaseline = estimatedBaseline; }

    public Instant getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(Instant updatedAt) { this.updatedAt = updatedAt; }
}
