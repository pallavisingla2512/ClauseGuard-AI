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
    @SuppressWarnings("unchecked")
    public ResponseEntity<NegotiationEntity> generateNegotiation(@RequestBody Map<String, Object> body) {
        String clauseId = body.get("clause_id") != null ? String.valueOf(body.get("clause_id")) : "clause-gen";
        String documentId = body.get("document_id") != null ? String.valueOf(body.get("document_id")) : "doc-health-01";
        String originalText = body.get("original_text") != null ? String.valueOf(body.get("original_text")) : "";
        String riskExplanation = body.get("risk_explanation") != null ? String.valueOf(body.get("risk_explanation"))
                : "";
        String tone = "polite";

        JsonNode negData;
        Object rawClauses = body.get("clauses");
        if (rawClauses instanceof List<?> clauseList && !clauseList.isEmpty()) {
            List<Map<String, String>> risks = clauseList.stream()
                    .filter(item -> item instanceof Map<?, ?>)
                    .map(item -> {
                        Map<?, ?> m = (Map<?, ?>) item;
                        return Map.of(
                                "section_title",
                                m.get("section_title") != null ? String.valueOf(m.get("section_title")) : "Clause",
                                "original_text",
                                m.get("original_text") != null ? String.valueOf(m.get("original_text")) : "",
                                "risk_explanation",
                                m.get("risk_explanation") != null ? String.valueOf(m.get("risk_explanation")) : "");
                    })
                    .toList();
            if (originalText.isBlank()) {
                originalText = risks.stream()
                        .map(r -> r.get("section_title") + ": " + r.get("original_text"))
                        .reduce((a, b) -> a + "\n\n" + b)
                        .orElse("");
            }
            if (riskExplanation.isBlank()) {
                riskExplanation = risks.stream()
                        .map(r -> r.get("section_title") + ": " + r.get("risk_explanation"))
                        .reduce((a, b) -> a + " | " + b)
                        .orElse("");
            }
            negData = risks.size() == 1
                    ? geminiAiService.generateNegotiationClause(
                            risks.get(0).get("original_text"),
                            risks.get(0).get("risk_explanation"),
                            tone)
                    : geminiAiService.generateMultiRiskNegotiation(risks);
        } else {
            negData = geminiAiService.generateNegotiationClause(originalText, riskExplanation, tone);
        }

        NegotiationEntity entity = NegotiationEntity.builder()
                .id("neg-" + UUID.randomUUID().toString().substring(0, 8))
                .clauseId(clauseId)
                .documentId(documentId)
                .originalText(originalText)
                .riskExplanation(riskExplanation)
                .proposedReplacement(negData.path("proposed_replacement").asText(originalText))
                .alternativeCompromise(
                        negData.path("alternative_compromise").asText("Mutual 30-day termination notice."))
                .talkingPoints(negData.has("talking_points") ? negData.path("talking_points").toString() : "[]")
                .emailTemplate(negData.path("email_template").asText(""))
                .whatsappTemplate(negData.path("whatsapp_template").asText(""))
                .status("draft")
                .tone(tone)
                .build();

        return ResponseEntity.ok(negotiationRepository.save(entity));
    }

    @PostMapping("/clauses/impact")
    public ResponseEntity<JsonNode> analyzeClauseImpact(@RequestBody Map<String, String> body) {
        String clauseId = body.get("clause_id");
        String sectionTitle = body.getOrDefault("section_title", "Selected Clause");
        String clauseText = body.getOrDefault("clause_text", "");
        String riskExplanation = body.getOrDefault("risk_explanation", "");
        String financialImplication = body.getOrDefault("financial_implication", "");

        if (clauseId != null && !clauseId.isBlank()) {
            ClauseEntity found = clauseRepository.findById(clauseId).orElse(null);
            if (found != null) {
                sectionTitle = found.getSectionTitle();
                clauseText = found.getClauseText();
                riskExplanation = found.getPlainExplanation();
                financialImplication = found.getFinancialImplication() != null ? found.getFinancialImplication() : "";
            }
        }

        return ResponseEntity.ok(
                geminiAiService.analyzeClauseImpact(sectionTitle, clauseText, riskExplanation, financialImplication));
    }

    @PostMapping("/chat")
    public ResponseEntity<Map<String, Object>> chat(@RequestBody Map<String, Object> body) {
        String documentId = body.get("document_id") != null ? String.valueOf(body.get("document_id")) : null;
        String query = String.valueOf(body.getOrDefault("query", ""));
        String mode = "agent";

        StringBuilder context = new StringBuilder();
        if (documentId != null && !documentId.isBlank() && !"null".equals(documentId)) {
            documentRepository.findById(documentId).ifPresent(doc -> context.append("Document: ").append(doc.getTitle())
                    .append(" (").append(doc.getDocumentType()).append(")\n")
                    .append(doc.getContentText() != null ? doc.getContentText() : "").append("\n"));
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
