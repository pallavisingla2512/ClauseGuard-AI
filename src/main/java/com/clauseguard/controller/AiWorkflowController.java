package com.clauseguard.controller;

import com.clauseguard.model.ClauseEntity;
import com.clauseguard.model.DocumentEntity;
import com.clauseguard.model.NegotiationEntity;
import com.clauseguard.repository.ClauseRepository;
import com.clauseguard.repository.DocumentRepository;
import com.clauseguard.repository.NegotiationRepository;
import com.clauseguard.service.GeminiAiService;
import com.fasterxml.jackson.databind.JsonNode;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class AiWorkflowController {

    private final GeminiAiService geminiAiService;
    private final NegotiationRepository negotiationRepository;
    private final DocumentRepository documentRepository;
    private final ClauseRepository clauseRepository;

    @PostMapping("/negotiations/generate")
    public ResponseEntity<NegotiationEntity> generateNegotiation(@RequestBody Map<String, String> body) {
        String clauseId = body.getOrDefault("clause_id", "clause-gen");
        String documentId = body.getOrDefault("document_id", "doc-health-01");
        String originalText = body.getOrDefault("original_text", "");
        String riskExplanation = body.getOrDefault("risk_explanation", "");
        String tone = body.getOrDefault("tone", "professional");

        JsonNode negData = geminiAiService.generateNegotiationClause(originalText, riskExplanation, tone);

        NegotiationEntity entity = NegotiationEntity.builder()
                .id("neg-" + UUID.randomUUID().toString().substring(0, 8))
                .clauseId(clauseId)
                .documentId(documentId)
                .originalText(originalText)
                .riskExplanation(riskExplanation)
                .proposedReplacement(negData.path("proposed_replacement").asText(originalText))
                .alternativeCompromise(negData.path("alternative_compromise").asText("Mutual 30-day termination notice."))
                .talkingPoints(negData.has("talking_points") ? negData.path("talking_points").toString() : "[]")
                .emailTemplate(negData.path("email_template").asText(""))
                .whatsappTemplate(negData.path("whatsapp_template").asText(""))
                .status("draft")
                .tone(tone)
                .build();

        return ResponseEntity.ok(negotiationRepository.save(entity));
    }

    @PostMapping("/chat")
    public ResponseEntity<Map<String, Object>> chat(@RequestBody Map<String, Object> body) {
        String documentId = body.get("document_id") != null ? String.valueOf(body.get("document_id")) : null;
        String query = String.valueOf(body.getOrDefault("query", ""));
        String mode = String.valueOf(body.getOrDefault("mode", "rag"));

        StringBuilder context = new StringBuilder();
        if (documentId != null && !documentId.isBlank() && !"null".equals(documentId)) {
            documentRepository.findById(documentId).ifPresent(doc ->
                    context.append("Document: ").append(doc.getTitle())
                            .append(" (").append(doc.getDocumentType()).append(")\n")
                            .append(doc.getContentText() != null ? doc.getContentText() : "").append("\n")
            );
            List<ClauseEntity> clauses = clauseRepository.findByDocumentId(documentId);
            for (ClauseEntity c : clauses) {
                context.append("Section: ").append(c.getSectionTitle())
                        .append(" | Text: ").append(c.getClauseText())
                        .append(" | Explanation: ").append(c.getPlainExplanation()).append("\n");
            }
        } else {
            List<DocumentEntity> docs = documentRepository.findTop5ByOrderByCreatedAtDesc();
            for (DocumentEntity d : docs) {
                context.append("Document: ").append(d.getTitle()).append("\n")
                        .append(d.getContentText() != null ? d.getContentText() : "").append("\n");
            }
        }

        return ResponseEntity.ok(geminiAiService.generateChatResponse(context.toString(), query, mode));
    }
}
