package com.clauseguard.controller;

import com.clauseguard.model.DocumentEntity;
import com.clauseguard.repository.DeadlineRepository;
import com.clauseguard.repository.DocumentRepository;
import com.clauseguard.repository.NotificationRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.Instant;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class DashboardAndHealthController {

    private final DocumentRepository documentRepository;
    private final DeadlineRepository deadlineRepository;
    private final NotificationRepository notificationRepository;

    @GetMapping("/health")
    public ResponseEntity<Map<String, Object>> health() {
        return ResponseEntity.ok(Map.of(
                "status", "ok",
                "timestamp", Instant.now().toString()
        ));
    }

    @GetMapping("/dashboard")
    public ResponseEntity<Map<String, Object>> dashboard() {
        List<DocumentEntity> allDocs = documentRepository.findAll();

        double totalExposure = allDocs.stream().mapToDouble(DocumentEntity::getEstimatedExposure).sum();
        int high = allDocs.stream().mapToInt(DocumentEntity::getRiskSummaryHigh).sum();
        int medium = allDocs.stream().mapToInt(DocumentEntity::getRiskSummaryMedium).sum();
        int low = allDocs.stream().mapToInt(DocumentEntity::getRiskSummaryLow).sum();

        long activeDeadlines = deadlineRepository.countByStatus("active");

        return ResponseEntity.ok(Map.of(
                "total_documents", allDocs.size(),
                "total_exposure", totalExposure,
                "risk_summary", Map.of("high", high, "medium", medium, "low", low),
                "upcoming_deadlines_count", activeDeadlines,
                "recent_documents", documentRepository.findTop5ByOrderByCreatedAtDesc(),
                "recent_deadlines", deadlineRepository.findTop5ByStatusOrderByDueDateAsc("active"),
                "notifications", notificationRepository.findTop10ByOrderByCreatedAtDesc()
        ));
    }
}
