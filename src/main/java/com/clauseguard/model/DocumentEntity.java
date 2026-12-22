package com.clauseguard.model;

import com.fasterxml.jackson.annotation.JsonProperty;
import com.fasterxml.jackson.annotation.JsonRawValue;
import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "documents")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class DocumentEntity {

    @Id
    private String id;

    @Column(nullable = false)
    private String title;

    @JsonProperty("file_name")
    @Column(name = "file_name", nullable = false)
    private String fileName;

    @JsonProperty("file_size")
    @Column(name = "file_size", nullable = false)
    private long fileSize;

    @JsonProperty("mime_type")
    @Column(name = "mime_type", nullable = false)
    private String mimeType;

    @JsonProperty("document_type")
    @Column(name = "document_type", nullable = false)
    private String documentType;

    @JsonProperty("domain_category")
    @Column(name = "domain_category")
    private String domainCategory;

    @Column(columnDefinition = "TEXT")
    private String summary;

    @JsonProperty("key_metrics")
    @JsonRawValue
    @Column(name = "key_metrics", columnDefinition = "TEXT")
    private String keyMetrics;

    @Column(nullable = false)
    private String status;

    @JsonProperty("fairness_score")
    @Column(name = "fairness_score", nullable = false)
    private int fairnessScore;

    @JsonProperty("risk_summary_high")
    @Column(name = "risk_summary_high")
    private int riskSummaryHigh;

    @JsonProperty("risk_summary_medium")
    @Column(name = "risk_summary_medium")
    private int riskSummaryMedium;

    @JsonProperty("risk_summary_low")
    @Column(name = "risk_summary_low")
    private int riskSummaryLow;

    @JsonProperty("risk_summary_safe")
    @Column(name = "risk_summary_safe")
    private int riskSummarySafe;

    @JsonProperty("estimated_exposure")
    @Column(name = "estimated_exposure")
    private double estimatedExposure;

    @Column(columnDefinition = "TEXT", nullable = false)
    private String parties;

    @JsonProperty("effective_date")
    @Column(name = "effective_date")
    private String effectiveDate;

    private String currency;

    private String jurisdiction;

    @JsonProperty("created_at")
    @Column(name = "created_at", nullable = false)
    private String createdAt;

    @JsonProperty("updated_at")
    @Column(name = "updated_at", nullable = false)
    private String updatedAt;

    @JsonProperty("is_demo")
    @Column(name = "is_demo")
    private int isDemo;

    @JsonProperty("content_text")
    @Column(name = "content_text", columnDefinition = "TEXT")
    private String contentText;

    @JsonProperty("storage_path")
    @Column(name = "storage_path")
    private String storagePath;
}
