package com.clauseguard.model;

import com.fasterxml.jackson.annotation.JsonProperty;
import com.fasterxml.jackson.annotation.JsonRawValue;
import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "simulations")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SimulationEntity {

    @Id
    private String id;

    @JsonProperty("document_id")
    @Column(name = "document_id", nullable = false)
    private String documentId;

    @JsonProperty("scenario_type")
    @Column(name = "scenario_type", nullable = false)
    private String scenarioType;

    @JsonProperty("input_params")
    @JsonRawValue
    @Column(name = "input_params", columnDefinition = "TEXT", nullable = false)
    private String inputParams;

    @JsonProperty("output_results")
    @JsonRawValue
    @Column(name = "output_results", columnDefinition = "TEXT", nullable = false)
    private String outputResults;

    @JsonProperty("created_at")
    @Column(name = "created_at", nullable = false)
    private String createdAt;
}
