package com.clauseguard.model;

import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "clauses")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ClauseEntity {

    @Id
    private String id;

    @JsonProperty("document_id")
    @Column(name = "document_id", nullable = false)
    private String documentId;

    @JsonProperty("page_number")
    @Column(name = "page_number", nullable = false)
    private int pageNumber;

    @JsonProperty("section_title")
    @Column(name = "section_title", nullable = false)
    private String sectionTitle;

    @JsonProperty("clause_text")
    @Column(name = "clause_text", columnDefinition = "TEXT", nullable = false)
    private String clauseText;

    @JsonProperty("plain_explanation")
    @Column(name = "plain_explanation", columnDefinition = "TEXT", nullable = false)
    private String plainExplanation;

    @Column(nullable = false)
    private String category;

    @Column(nullable = false)
    private String severity;

    @Column(nullable = false)
    private double confidence;

    @JsonProperty("financial_implication")
    @Column(name = "financial_implication", columnDefinition = "TEXT")
    private String financialImplication;

    @JsonProperty("user_obligation")
    @Column(name = "user_obligation", columnDefinition = "TEXT")
    private String userObligation;

    @JsonProperty("recommended_action")
    @Column(name = "recommended_action", columnDefinition = "TEXT")
    private String recommendedAction;

    @JsonProperty("source_citation")
    @Column(name = "source_citation", nullable = false)
    private String sourceCitation;

    private boolean negotiable;
}
