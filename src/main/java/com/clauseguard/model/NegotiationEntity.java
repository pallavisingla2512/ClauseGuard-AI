package com.clauseguard.model;

import com.fasterxml.jackson.annotation.JsonProperty;
import com.fasterxml.jackson.annotation.JsonRawValue;
import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "negotiations")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class NegotiationEntity {

    @Id
    private String id;

    @JsonProperty("clause_id")
    @Column(name = "clause_id", nullable = false)
    private String clauseId;

    @JsonProperty("document_id")
    @Column(name = "document_id", nullable = false)
    private String documentId;

    @JsonProperty("original_text")
    @Column(name = "original_text", columnDefinition = "TEXT", nullable = false)
    private String originalText;

    @JsonProperty("risk_explanation")
    @Column(name = "risk_explanation", columnDefinition = "TEXT", nullable = false)
    private String riskExplanation;

    @JsonProperty("proposed_replacement")
    @Column(name = "proposed_replacement", columnDefinition = "TEXT", nullable = false)
    private String proposedReplacement;

    @JsonProperty("alternative_compromise")
    @Column(name = "alternative_compromise", columnDefinition = "TEXT", nullable = false)
    private String alternativeCompromise;

    @JsonProperty("talking_points")
    @JsonRawValue
    @Column(name = "talking_points", columnDefinition = "TEXT", nullable = false)
    private String talkingPoints;

    @JsonProperty("email_template")
    @Column(name = "email_template", columnDefinition = "TEXT", nullable = false)
    private String emailTemplate;

    @JsonProperty("whatsapp_template")
    @Column(name = "whatsapp_template", columnDefinition = "TEXT", nullable = false)
    private String whatsappTemplate;

    @Column(nullable = false)
    private String status;

    @Column(nullable = false)
    private String tone;
}
