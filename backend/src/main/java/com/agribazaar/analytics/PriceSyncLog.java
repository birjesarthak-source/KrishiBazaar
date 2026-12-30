package com.agribazaar.analytics;

import jakarta.persistence.*;
import java.time.Instant;
import java.time.LocalDate;

@Entity
@Table(name = "price_sync_logs")
public class PriceSyncLog {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "source_name", nullable = false, length = 80)
    private String sourceName;

    @Column(name = "trigger_type", nullable = false, length = 40)
    private String triggerType;

    @Column(nullable = false, length = 40)
    private String status;

    @Column(name = "records_fetched", nullable = false)
    private int recordsFetched;

    @Column(name = "records_saved", nullable = false)
    private int recordsSaved;

    @Column(name = "records_skipped", nullable = false)
    private int recordsSkipped;

    @Column(name = "source_report_date")
    private LocalDate sourceReportDate;

    @Column(name = "error_message")
    private String errorMessage;

    @Column(name = "started_at", nullable = false)
    private Instant startedAt = Instant.now();

    @Column(name = "finished_at")
    private Instant finishedAt;

    public Long getId() { return id; }
    public String getSourceName() { return sourceName; }
    public void setSourceName(String sourceName) { this.sourceName = sourceName; }
    public String getTriggerType() { return triggerType; }
    public void setTriggerType(String triggerType) { this.triggerType = triggerType; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public int getRecordsFetched() { return recordsFetched; }
    public void setRecordsFetched(int recordsFetched) { this.recordsFetched = recordsFetched; }
    public int getRecordsSaved() { return recordsSaved; }
    public void setRecordsSaved(int recordsSaved) { this.recordsSaved = recordsSaved; }
    public int getRecordsSkipped() { return recordsSkipped; }
    public void setRecordsSkipped(int recordsSkipped) { this.recordsSkipped = recordsSkipped; }
    public LocalDate getSourceReportDate() { return sourceReportDate; }
    public void setSourceReportDate(LocalDate sourceReportDate) { this.sourceReportDate = sourceReportDate; }
    public String getErrorMessage() { return errorMessage; }
    public void setErrorMessage(String errorMessage) { this.errorMessage = errorMessage; }
    public Instant getStartedAt() { return startedAt; }
    public void setStartedAt(Instant startedAt) { this.startedAt = startedAt; }
    public Instant getFinishedAt() { return finishedAt; }
    public void setFinishedAt(Instant finishedAt) { this.finishedAt = finishedAt; }
}
