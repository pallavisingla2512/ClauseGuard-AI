package com.clauseguard.model;

import com.fasterxml.jackson.annotation.JsonProperty;
import com.fasterxml.jackson.annotation.JsonRawValue;
import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "deadlines")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class DeadlineEntity {

    @Id
    private String id;

    @JsonProperty("document_id")
    @Column(name = "document_id", nullable = false)
    private String documentId;

    @JsonProperty("document_title")
    @Column(name = "document_title", nullable = false)
    private String documentTitle;

    @Column(nullable = false)
    private String title;

    @JsonProperty("deadline_type")
    @Column(name = "deadline_type", nullable = false)
    private String deadlineType;

    @JsonProperty("due_date")
    @Column(name = "due_date", nullable = false)
    private String dueDate;

    @JsonProperty("reminder_days")
    @JsonRawValue
    @Column(name = "reminder_days", nullable = false)
    private String reminderDays;

    @Column(nullable = false)
    private String status;

    @JsonProperty("source_clause")
    @Column(name = "source_clause", columnDefinition = "TEXT", nullable = false)
    private String sourceClause;
}
