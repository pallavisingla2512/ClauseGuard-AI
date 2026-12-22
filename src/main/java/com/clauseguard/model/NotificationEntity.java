package com.clauseguard.model;

import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "notifications")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class NotificationEntity {

    @Id
    private String id;

    @Column(nullable = false)
    private String title;

    @Column(columnDefinition = "TEXT", nullable = false)
    private String message;

    @Column(nullable = false)
    private String type;

    @Column(name = "is_read")
    private boolean read;

    @JsonProperty("created_at")
    @Column(name = "created_at", nullable = false)
    private String createdAt;

    @JsonProperty("link_to")
    @Column(name = "link_to")
    private String linkTo;
}
