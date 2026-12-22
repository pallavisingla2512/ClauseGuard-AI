package com.clauseguard.controller;

import com.clauseguard.model.DeadlineEntity;
import com.clauseguard.model.NotificationEntity;
import com.clauseguard.repository.DeadlineRepository;
import com.clauseguard.repository.NotificationRepository;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class WatchdogController {

    private final DeadlineRepository deadlineRepository;
    private final NotificationRepository notificationRepository;
    private final ObjectMapper objectMapper;

    @GetMapping("/deadlines")
    public ResponseEntity<List<DeadlineEntity>> getDeadlines() {
        return ResponseEntity.ok(deadlineRepository.findAllByOrderByDueDateAsc());
    }

    @PostMapping("/deadlines")
    public ResponseEntity<DeadlineEntity> createDeadline(@RequestBody Map<String, Object> body) throws Exception {
        String reminderJson = body.get("reminder_days") != null
                ? objectMapper.writeValueAsString(body.get("reminder_days"))
                : "[7,1]";

        DeadlineEntity entity = DeadlineEntity.builder()
                .id("dl-" + UUID.randomUUID().toString().substring(0, 8))
                .documentId(String.valueOf(body.getOrDefault("document_id", "doc-health-01")))
                .documentTitle(String.valueOf(body.getOrDefault("document_title", "Contract")))
                .title(String.valueOf(body.getOrDefault("title", "Deadline")))
                .deadlineType(String.valueOf(body.getOrDefault("deadline_type", "general")))
                .dueDate(String.valueOf(body.getOrDefault("due_date", "")))
                .reminderDays(reminderJson)
                .status("active")
                .sourceClause(String.valueOf(body.getOrDefault("source_clause", "")))
                .build();

        return ResponseEntity.ok(deadlineRepository.save(entity));
    }

    @PatchMapping("/deadlines/{id}")
    public ResponseEntity<Map<String, Boolean>> updateDeadlineStatus(
            @PathVariable String id,
            @RequestBody Map<String, String> body) {
        deadlineRepository.findById(id).ifPresent(dl -> {
            dl.setStatus(body.getOrDefault("status", "completed"));
            deadlineRepository.save(dl);
        });
        return ResponseEntity.ok(Map.of("success", true));
    }

    @DeleteMapping("/deadlines/{id}")
    public ResponseEntity<Map<String, Boolean>> deleteDeadline(@PathVariable String id) {
        deadlineRepository.deleteById(id);
        return ResponseEntity.ok(Map.of("success", true));
    }

    @GetMapping("/notifications")
    public ResponseEntity<List<NotificationEntity>> getNotifications() {
        return ResponseEntity.ok(notificationRepository.findAllByOrderByCreatedAtDesc());
    }

    @PatchMapping("/notifications/{id}")
    public ResponseEntity<Map<String, Boolean>> markNotificationRead(@PathVariable String id) {
        notificationRepository.findById(id).ifPresent(n -> {
            n.setRead(true);
            notificationRepository.save(n);
        });
        return ResponseEntity.ok(Map.of("success", true));
    }
}
