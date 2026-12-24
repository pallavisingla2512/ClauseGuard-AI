package com.clauseguard.controller;

import com.clauseguard.model.ClauseEntity;
import com.clauseguard.model.DocumentEntity;
import com.clauseguard.repository.*;
import com.clauseguard.service.GeminiAiService;
import com.clauseguard.service.PdfExtractionService;
import com.clauseguard.service.PdfReportService;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;
import lombok.RequiredArgsConstructor;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/documents")
@RequiredArgsConstructor
public class DocumentController {

    private final DocumentRepository documentRepository;
    private final ClauseRepository clauseRepository;
    private final DeadlineRepository deadlineRepository;
    private final SimulationRepository simulationRepository;
    private final NegotiationRepository negotiationRepository;
    private final PdfExtractionService pdfExtractionService;
    private final PdfReportService pdfReportService;
    private final GeminiAiService geminiAiService;
    private final ObjectMapper objectMapper;

    @GetMapping
    public ResponseEntity<List<DocumentEntity>> listDocuments() {
        return ResponseEntity.ok(documentRepository.findAllByOrderByCreatedAtDesc());
    }

    @PostMapping(value = "/validate", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<?> validateUpload(@RequestParam("file") MultipartFile file) throws Exception {
        if (file == null || file.isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("error", "Please select a document."));
        }
        String fileName = file.getOriginalFilename() != null ? file.getOriginalFilename() : "document";
        String lowerName = fileName.toLowerCase();
        if (!lowerName.endsWith(".pdf") && !lowerName.endsWith(".txt")) {
            return ResponseEntity.badRequest().body(Map.of("error", "Only PDF and TXT files are supported."));
        }
        if (file.getSize() > 25L * 1024 * 1024) {
            return ResponseEntity.badRequest().body(Map.of("error", "File is larger than the 25MB limit."));
        }
        String tempPath = null;
        try {
            tempPath = pdfExtractionService.saveFile(file);
            String text = pdfExtractionService.extractText(file, tempPath);
            if (text == null || text.isBlank()) {
                return ResponseEntity.unprocessableEntity().body(Map.of("is_supported", false,
                        "document_type", "unclear", "message",
                        "No readable text was found. Please upload a text-based PDF or TXT file."));
            }
            JsonNode classification = geminiAiService.classifyDocumentType(text, fileName);
            return ResponseEntity.ok()
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(classification.toString());
        } finally {
            deleteRejectedUpload(tempPath);
        }
    }

    @PostMapping(value = "/upload", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<?> uploadJson(@RequestBody Map<String, String> body) {
        String title = body.getOrDefault("title", "Custom Document");
        String pastedText = body.getOrDefault("pasted_text", "");
        if (pastedText.isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("error", "Please provide document text to analyze."));
        }
        JsonNode analysis = geminiAiService.analyzeDocument(pastedText, "pasted-document.txt");
        if (!isSupportedDocument(analysis))
            return unsupportedDocumentResponse();
        DocumentEntity created = analyzeAndPersist(title, "pasted-document.txt", pastedText.length(), "text/plain",
                pastedText, null, analysis);
        return ResponseEntity.ok(created);
    }

    @PostMapping(value = "/upload", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<?> uploadMultipart(
            @RequestParam(value = "file", required = false) MultipartFile file,
            @RequestParam(value = "title", required = false) String title,
            @RequestParam(value = "pasted_text", defaultValue = "") String pastedText) throws Exception {

        String docTitle = title;
        String fileName = "pasted-document.txt";
        long fileSize = pastedText.length();
        String mimeType = "text/plain";
        String extractedText = pastedText;
        String savedPath = null;

        if (file != null && !file.isEmpty()) {
            fileName = file.getOriginalFilename() != null ? file.getOriginalFilename() : "document";
            String lowerName = fileName.toLowerCase();
            if (!lowerName.endsWith(".pdf") && !lowerName.endsWith(".txt")) {
                return ResponseEntity.badRequest().body(Map.of("error",
                        "Unsupported file format. Upload a PDF or TXT health insurance policy or rental agreement."));
            }
            if (file.getSize() > 25L * 1024 * 1024) {
                return ResponseEntity.badRequest().body(Map.of("error", "File is larger than the 25MB limit."));
            }
            if (docTitle == null || docTitle.isBlank())
                docTitle = fileName;
            fileSize = file.getSize();
            mimeType = file.getContentType() != null ? file.getContentType()
                    : (lowerName.endsWith(".pdf") ? "application/pdf" : "text/plain");
            savedPath = pdfExtractionService.saveFile(file);
            extractedText = pdfExtractionService.extractText(file, savedPath);
        } else if (docTitle == null || docTitle.isBlank()) {
            docTitle = "Pasted Document Text";
        }

        if (extractedText == null || extractedText.isBlank()) {
            deleteRejectedUpload(savedPath);
            return ResponseEntity.badRequest()
                    .body(Map.of("error", "No readable text was found. Please upload a text-based PDF or TXT file."));
        }

        JsonNode analysis = geminiAiService.analyzeDocument(extractedText, fileName);
        if (!isSupportedDocument(analysis)) {
            deleteRejectedUpload(savedPath);
            return unsupportedDocumentResponse();
        }

        DocumentEntity created = analyzeAndPersist(docTitle, fileName, fileSize, mimeType, extractedText, savedPath,
                analysis);
        return ResponseEntity.ok(created);
    }

    private boolean isSupportedDocument(JsonNode analysis) {
        String type = analysis.path("document_type").asText("").toLowerCase();
        String domain = analysis.path("domain_category").asText("").toUpperCase();
        boolean healthInsurance = domain.equals("INSURANCE") &&
                (type.equals("health_insurance") || type.equals("health_insurance_policy"));
        boolean rentalAgreement = domain.equals("REAL_ESTATE") &&
                (type.equals("rental_agreement") || type.equals("rental_lease_agreement"));
        return healthInsurance || rentalAgreement;
    }

    private ResponseEntity<Map<String, String>> unsupportedDocumentResponse() {
        return ResponseEntity.status(HttpStatus.UNSUPPORTED_MEDIA_TYPE).body(Map.of(
                "error",
                "This is not a valid health insurance policy or rental agreement. Only health insurance policies and rental agreements are allowed."));
    }

    private void deleteRejectedUpload(String savedPath) {
        if (savedPath == null || savedPath.isBlank())
            return;
        try {
            Files.deleteIfExists(Path.of(savedPath));
        } catch (Exception ignored) {
            /* Rejection must still be returned if cleanup fails. */ }
    }

    private DocumentEntity analyzeAndPersist(
            String fallbackTitle,
            String fileName,
            long fileSize,
            String mimeType,
            String extractedText,
            String savedPath,
            JsonNode analysis) {
        String docId = "doc-" + UUID.randomUUID().toString().substring(0, 8);
        String now = Instant.now().toString();
        JsonNode riskNode = analysis.path("risk_summary");

        DocumentEntity doc = DocumentEntity.builder()
                .id(docId)
                .title(analysis.path("title").asText(fallbackTitle))
                .fileName(fileName)
                .fileSize(fileSize)
                .mimeType(mimeType)
                .documentType(analysis.path("document_type").asText("unknown"))
                .domainCategory(analysis.path("domain_category").asText("GENERAL"))
                .summary(analysis.path("summary").asText(""))
                .keyMetrics(analysis.has("key_metrics") ? analysis.path("key_metrics").toString() : "{}")
                .status("audited")
                .fairnessScore(analysis.path("fairness_score").asInt(70))
                .riskSummaryHigh(riskNode.path("high").asInt(1))
                .riskSummaryMedium(riskNode.path("medium").asInt(1))
                .riskSummaryLow(riskNode.path("low").asInt(1))
                .riskSummarySafe(riskNode.path("safe").asInt(3))
                .estimatedExposure(analysis.path("estimated_exposure").asDouble(25000))
                .parties(analysis.has("parties") ? analysis.path("parties").toString() : "[\"Party A\",\"Party B\"]")
                .effectiveDate(analysis.path("effective_date").asText(LocalDate.now().toString()))
                .currency(analysis.path("currency").asText("INR"))
                .jurisdiction(analysis.path("jurisdiction").asText("India"))
                .createdAt(now)
                .updatedAt(now)
                .isDemo(0)
                .contentText(extractedText)
                .storagePath(savedPath)
                .build();

        documentRepository.save(doc);

        JsonNode clausesNode = analysis.path("clauses");
        if (clausesNode.isArray()) {
            for (JsonNode c : clausesNode) {
                ClauseEntity clause = ClauseEntity.builder()
                        .id("clause-" + UUID.randomUUID().toString().substring(0, 8))
                        .documentId(docId)
                        .pageNumber(c.path("page_number").asInt(1))
                        .sectionTitle(c.path("section_title").asText("General Term"))
                        .clauseText(c.path("clause_text").asText("Clause content..."))
                        .plainExplanation(c.path("plain_explanation").asText("Explanation..."))
                        .category(c.path("category").asText("financial_traps"))
                        .severity(c.path("severity").asText("medium"))
                        .confidence(c.path("confidence").asDouble(0.9))
                        .financialImplication(c.path("financial_implication").asText(""))
                        .userObligation(c.path("user_obligation").asText(""))
                        .recommendedAction(c.path("recommended_action").asText(""))
                        .sourceCitation(c.path("source_citation").asText("Page 1"))
                        .negotiable(c.path("negotiable").asBoolean(true))
                        .build();
                clauseRepository.save(clause);
            }
        }

        return doc;
    }

    @GetMapping("/{id}")
    public ResponseEntity<?> getDocument(@PathVariable String id) {
        return documentRepository.findById(id)
                .<ResponseEntity<?>>map(ResponseEntity::ok)
                .orElseGet(
                        () -> ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("error", "Document not found")));
    }

    @GetMapping("/{id}/clauses")
    public ResponseEntity<List<ClauseEntity>> getClauses(@PathVariable String id) {
        return ResponseEntity.ok(clauseRepository.findByDocumentId(id));
    }

    @GetMapping("/{id}/calculator-profile")
    public ResponseEntity<?> getCalculatorProfile(@PathVariable String id,
            @RequestParam(defaultValue = "false") boolean refresh) throws Exception {
        DocumentEntity document = documentRepository.findById(id).orElse(null);
        if (document == null) return ResponseEntity.notFound().build();
        Path profile = Path.of("data", "policy-profiles", id + "-calculator.json");
        ObjectNode response;
        if (Files.exists(profile) && !refresh) {
            response = (ObjectNode) objectMapper.readTree(Files.readString(profile));
        } else {
            JsonNode analysis = geminiAiService.analyzeDocument(document.getContentText(), document.getFileName());
            JsonNode values = analysis.path("calculator_values");
            response = objectMapper.createObjectNode();
            response.put("document_id", id);
            response.put("issued_policy", values.path("is_issued_policy").asBoolean(false));
            response.set("calculator_values", values.isObject() ? values : objectMapper.createObjectNode());
            Files.createDirectories(profile.getParent());
            Files.writeString(profile, objectMapper.writerWithDefaultPrettyPrinter().writeValueAsString(response));
        }
        Map<String, Object> body = objectMapper.convertValue(response,
                new com.fasterxml.jackson.core.type.TypeReference<Map<String, Object>>() {});
        return ResponseEntity.ok(body);
    }

    @GetMapping("/{id}/file")
    public ResponseEntity<?> downloadUploadedFile(@PathVariable String id) throws Exception {
        DocumentEntity doc = documentRepository.findById(id).orElse(null);
        if (doc == null) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("error", "Document not found"));
        }
        String baseTitle = (doc.getTitle() != null && !doc.getTitle().isBlank() ? doc.getTitle() : "document")
                .replaceAll("[^a-zA-Z0-9._-]", "_");
        String storagePath = doc.getStoragePath();
        if (storagePath != null && !storagePath.isBlank()) {
            Path path = Path.of(storagePath);
            if (Files.exists(path) && Files.isRegularFile(path)) {
                Resource resource = new FileSystemResource(path.toFile());
                String fileName = doc.getFileName() != null && !doc.getFileName().isBlank()
                        ? doc.getFileName() : baseTitle;
                MediaType contentType = MediaType.APPLICATION_OCTET_STREAM;
                try {
                    String detected = Files.probeContentType(path);
                    if (detected != null) contentType = MediaType.parseMediaType(detected);
                } catch (Exception ignored) { }
                return ResponseEntity.ok()
                        .contentType(contentType)
                        .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + fileName + "\"")
                        .body(resource);
            }
        }
        return ResponseEntity.status(HttpStatus.NOT_FOUND)
                .body(Map.of("error", "The original uploaded document is not available for download."));
    }

    @GetMapping("/{id}/report")
    public ResponseEntity<?> downloadReport(@PathVariable String id) throws Exception {
        DocumentEntity doc = documentRepository.findById(id).orElse(null);
        if (doc == null) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("error", "Document not found"));
        }
        List<ClauseEntity> clauses = clauseRepository.findByDocumentId(id);
        byte[] pdfBytes = pdfReportService.generateAuditReport(doc, clauses);
        String safeTitle = doc.getTitle().replaceAll("[^a-zA-Z0-9._-]", "_");
        return ResponseEntity.ok()
                .contentType(MediaType.APPLICATION_PDF)
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + safeTitle + "_audit_report.pdf\"")
                .body(pdfBytes);
    }

    @GetMapping("/{id}/simulations")
    public ResponseEntity<?> getDocumentSimulations(@PathVariable String id) {
        return ResponseEntity.ok(simulationRepository.findByDocumentId(id));
    }

    @PostMapping("/compare")
    @SuppressWarnings("unchecked")
    public ResponseEntity<?> compareDocuments(@RequestBody Map<String, Object> body) {
        Object rawIds = body.get("document_ids");
        if (!(rawIds instanceof List<?> idList) || idList.size() < 2) {
            return ResponseEntity.badRequest().body(Map.of("error", "Please select at least 2 documents to compare."));
        }
        List<String> ids = idList.stream().map(String::valueOf).toList();
        List<DocumentEntity> docs = documentRepository.findAllById(ids);
        if (docs.size() < 2) {
            return ResponseEntity.badRequest().body(Map.of("error", "Selected documents not found."));
        }
        String userGoal = body.get("user_goal") != null ? String.valueOf(body.get("user_goal")) : "";
        JsonNode comparison = geminiAiService.compareDocuments(docs, userGoal);
        return ResponseEntity.ok()
                .contentType(MediaType.APPLICATION_JSON)
                .body(comparison.toString());
    }

    @DeleteMapping("/{id}")
    @Transactional
    public ResponseEntity<Map<String, Boolean>> deleteDocument(@PathVariable String id) {
        clauseRepository.deleteByDocumentId(id);
        deadlineRepository.deleteByDocumentId(id);
        simulationRepository.deleteByDocumentId(id);
        negotiationRepository.deleteByDocumentId(id);
        documentRepository.deleteById(id);
        return ResponseEntity.ok(Map.of("success", true));
    }
}
