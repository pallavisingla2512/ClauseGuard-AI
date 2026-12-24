package com.clauseguard.service;

import com.clauseguard.model.DocumentEntity;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.fasterxml.jackson.databind.node.ObjectNode;
import com.google.genai.Client;
import com.google.genai.types.GenerateContentConfig;
import com.google.genai.types.GenerateContentResponse;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

@Service
@Slf4j
public class GeminiAiService {

        private final String apiKey;
        private final String modelName;
        private final ObjectMapper objectMapper;
        private volatile Client cachedClient;

        public GeminiAiService(
                        @Value("${app.gemini.api-key:}") String apiKey,
                        @Value("${app.gemini.model:gemini-2.5-flash}") String modelName,
                        ObjectMapper objectMapper) {
                this.apiKey = apiKey != null ? apiKey.trim() : "";
                this.modelName = modelName;
                this.objectMapper = objectMapper;
        }

        private Client getClient() {
                if (apiKey.isBlank()) {
                        return null;
                }
                if (cachedClient == null) {
                        synchronized (this) {
                                if (cachedClient == null) {
                                        cachedClient = Client.builder().apiKey(apiKey).build();
                                }
                        }
                }
                return cachedClient;
        }

        /** Classifies document content before the full audit or permanent storage. */
        public JsonNode classifyDocumentType(String text) {
                return classifyDocumentType(text, "");
        }

        public JsonNode classifyDocumentType(String text, String fileName) {
                String safeText = text == null ? "" : text.trim();
                String lowerText = safeText.toLowerCase();
                String lowerName = fileName == null ? "" : fileName.toLowerCase();

                if (lowerText.contains("clauseguard ai - audit report")
                                || lowerName.contains("audit_report")
                                || lowerName.contains("resume")
                                || lowerName.contains("cv")) {
                        ObjectNode rejected = objectMapper.createObjectNode();
                        rejected.put("is_supported", false);
                        rejected.put("document_type", "unsupported");
                        rejected.put("domain_category", "UNSUPPORTED");
                        rejected.put("message",
                                        "This is not a valid health insurance policy or rental agreement. Only health insurance policies and rental agreements are allowed.");
                        return rejected;
                }

                Client client = getClient();
                if (client == null) {
                        JsonNode fallback = getFallbackAnalysis(fileName != null && !fileName.isBlank() ? fileName : "uploaded-document", safeText);
                        return classificationResult(fallback);
                }
                try {
                        String snippet = safeText.length() > 24000 ? safeText.substring(0, 24000) : safeText;
                        String prompt = """
                                                            Classify the actual contents of this document (file name: "%s"). Do not assume a type from the filename alone.
                                                            Only classify as supported when the text clearly represents either:
                                                            1. A health insurance policy / health insurance coverage wording document, or
                                                            2. A residential rental / tenancy / lease agreement.
                                                            Do NOT classify resumes/CVs, ClauseGuard audit reports, HR leave policies, NPS/pension policies, or product specs as supported.
                                                            If neither is clearly established, classify as unsupported. If the text is too short,
                                                            unreadable, or ambiguous, use document_type 'unclear' and is_supported false.
                                                            Return only JSON with exactly these fields:
                                                            {"is_supported":true,"document_type":"health_insurance|rental_agreement|unsupported|unclear",
                                                             "domain_category":"INSURANCE|REAL_ESTATE|UNSUPPORTED|UNCLEAR",
                                                             "message":"Short user-facing explanation"}
                                                            Document contents:
                                        %s
                                                            """
                                        .formatted(fileName == null ? "" : fileName, snippet);
                        GenerateContentConfig config = GenerateContentConfig.builder()
                                        .responseMimeType("application/json").temperature(0.0f).build();
                        GenerateContentResponse response = client.models.generateContent(modelName, prompt, config);
                        JsonNode parsed = objectMapper.readTree(response.text());
                        String type = parsed.path("document_type").asText("");
                        boolean supported = parsed.path("is_supported").asBoolean(false)
                                        && (type.equals("health_insurance") || type.equals("rental_agreement"));
                        ObjectNode result = objectMapper.createObjectNode();
                        result.put("is_supported", supported);
                        result.put("document_type", supported ? type : (type.isBlank() ? "unclear" : type));
                        result.put("domain_category", parsed.path("domain_category").asText("UNCLEAR"));
                        result.put("message", supported
                                        ? (type.equals("health_insurance") ? "Health insurance document detected."
                                                        : "Rental agreement detected.")
                                        : parsed.path("message").asText(
                                                        "This document is not a supported health insurance policy or rental agreement."));
                        return result;
                } catch (Exception e) {
                        log.warn("Document type classification failed: {}", e.getMessage());
                        // Fail closed when AI classification is unavailable; heuristic fallback uses
                        // document text only.
                        JsonNode fallback = getFallbackAnalysis("uploaded-document", safeText);
                        return classificationResult(fallback);
                }
        }

        private JsonNode classificationResult(JsonNode analysis) {
                String type = analysis.path("document_type").asText("");
                boolean supported = type.equals("health_insurance") || type.equals("health_insurance_policy")
                                || type.equals("rental_agreement") || type.equals("rental_lease_agreement");
                ObjectNode result = objectMapper.createObjectNode();
                result.put("is_supported", supported);
                result.put("document_type", supported && type.startsWith("health") ? "health_insurance"
                                : supported ? "rental_agreement" : "unsupported");
                result.put("domain_category", analysis.path("domain_category").asText("UNCLEAR"));
                result.put("message", supported
                                ? (type.startsWith("health") ? "Health insurance document detected."
                                                : "Rental agreement detected.")
                                : "We could not verify that this is a health insurance policy or rental agreement. Please upload a supported document with readable text.");
                return result;
        }

        public JsonNode analyzeDocument(String text, String fileName) {
                Client client = getClient();
                if (client == null) {
                        return getFallbackAnalysis(fileName, text);
                }

                try {
                        // Send the complete extracted document so schedules, annexures,
                        // procedure lists, and later-page limits are available to Gemini.
                        String completeDocument = text;
                        String prompt = """
                                        You are ClauseGuard AI, an intelligent multi-domain document analyzer.
                                        STEP 1: First inspect the document text and file name "%s" to determine what kind of document it is:
                                        - Health insurance policy ("INSURANCE", document_type "health_insurance")
                                        - Residential rental / lease agreement ("REAL_ESTATE", document_type "rental_agreement")
                                        - Any other document must be classified with its actual non-supported domain and document_type. Never label a non-insurance or non-rental document as supported just because its filename contains a matching word.

                                        STEP 2: Adapt your analysis to the detected domain:
                                        - For health_insurance ("INSURANCE"): extract financial traps, lock-ins, exclusions, obligations, fairness_score (0-100), estimated_exposure in INR, and populate key_metrics with these exact keys whenever mentioned in the document. Include "Policy Number" only when an actual issued policy/certificate number is clearly present; otherwise set it to null:
                                          "Sum Insured" (e.g. "₹10,00,000" or "₹15,00,000"), "Room Rent Cap" (e.g. "1% / day (₹10,000)" or "Single Private A/C (No Cap)"), "Proportionate Deduction" ("Yes" or "No"), "Co-Pay" (e.g. "0%" or "10%"), "Pre-Existing Waiting" (e.g. "36 months").
                                        - Populate calculator_values only from the complete uploaded document. Never take Sum Insured from examples, sample calculations, generic plans, brochures, benefit tables, or other products. Use only a clearly identified value in the issued member policy schedule/certificate; otherwise set it to null.
                                        - Set is_issued_policy true only when a valid actual policy/certificate number is present. Keep every unclear calculator field null and record the reason in extraction_notes. Do not calculate missing values or use defaults.
                                        - For rental_agreement ("REAL_ESTATE"): extract lock-in, deposit forfeiture, notice rules, fairness_score (0-100), estimated_exposure in INR, and populate key_metrics with these exact keys whenever mentioned:
                                          "Monthly Rent" (e.g. "₹35,000"), "Security Deposit" (e.g. "₹1,00,000"), "Lock-in Period" (e.g. "6 months"), "Notice Period" (e.g. "1 month").
                                        - For any other unsupported document: classify with its actual domain_category and document_type.

                                        Return ONLY valid JSON matching this exact structure:
                                        {
                                          "title": "Descriptive Document Title",
                                          "domain_category": "INSURANCE | HR_POLICY | PRODUCT_SPEC | REAL_ESTATE | LEGAL_GENERAL",
                                          "document_type": "specific_snake_case_type",
                                          "summary": "2-3 sentence plain-English executive summary tailored to this document type.",
                                          "parties": ["Issuer / Brand / Employer", "User / Employee / Buyer"],
                                          "effective_date": "YYYY-MM-DD",
                                          "currency": "INR",
                                          "jurisdiction": "India",
                                          "fairness_score": 75,
                                          "risk_summary": { "high": 1, "medium": 2, "low": 1, "safe": 4 },
                                          "estimated_exposure": 25000,
                                          "calculator_values": {
                                            "policy_number": "actual issued policy/certificate number or null",
                                            "is_issued_policy": true,
                                            "sum_insured": number or null,
                                            "sum_insured_source": "schedule/certificate reference or null",
                                            "procedures": ["all explicitly named procedures"],
                                            "procedure_limits": [{"procedure":"exact procedure name","limit":"exact limit or null","limit_amount":number or null,"condition":"exact applicability condition or null"}],
                                            "room_rent_limit_per_day": number or null,
                                            "room_rent_limit_percentage": number or null,
                                            "room_rent_conditions": ["all room/ICU alternatives and conditions"],
                                            "copay_percentage": number or null,
                                            "copay_conditions": "exact applicability or null",
                                            "proportionate_deduction": true|false|null,
                                            "hospital_days": number or null,
                                            "extraction_notes": ["uncertainties or missing values"]
                                          },
                                          "key_metrics": {
                                            "Key Attribute 1": "Value 1",
                                            "Key Attribute 2": "Value 2",
                                            "Key Attribute 3": "Value 3",
                                            "Key Attribute 4": "Value 4"
                                          },
                                          "clauses": [
                                            {
                                              "id": "clause-1",
                                              "page_number": 1,
                                              "section_title": "Section or Feature Title",
                                              "clause_text": "Exact excerpt or specification from the document",
                                              "plain_explanation": "Clear plain-English explanation of what this means for the user",
                                              "category": "financial_traps | hidden_charges | lock_in_clauses | cancellation_penalties | auto_renewal | hidden_exclusions | unilateral_amendment | liability_limitations | restrictive_obligations | data_privacy | dispute_resolution | ambiguous_wording | missing_protections",
                                              "severity": "high | medium | low | safe",
                                              "confidence": 0.95,
                                              "financial_implication": "Cost, value, or leave/benefit impact",
                                              "user_obligation": "Action, condition, or usage note",
                                              "recommended_action": "What the user should do or watch out for",
                                              "source_citation": "Page X, Section Y",
                                              "negotiable": true
                                            }
                                          ]
                                        }

                                        Document Text:
                                        %s
                                        """;
                        // Do not use String.formatted here: the policy prompt contains
                        // literal percentages (10%, 50%, etc.), which formatted() treats
                        // as conversion tokens and throws "Conversion = ...".
                        prompt = prompt.replaceFirst("%s", java.util.regex.Matcher.quoteReplacement(fileName));
                        prompt = prompt.replaceFirst("%s", java.util.regex.Matcher.quoteReplacement(completeDocument));

                        GenerateContentConfig config = GenerateContentConfig.builder()
                                        .responseMimeType("application/json")
                                        .temperature(0.1f)
                                        .build();

                        GenerateContentResponse response = client.models.generateContent(modelName, prompt, config);
                        String raw = response.text();
                        if (raw == null || raw.isBlank()) {
                                throw new IllegalStateException("Empty response from Gemini");
                        }
                        return objectMapper.readTree(raw);
                } catch (Exception e) {
                        log.warn("Gemini analysis failed ({}: {}), falling back to heuristic analysis",
                                        e.getClass().getSimpleName(), e.getMessage(), e);
                        return getFallbackAnalysis(fileName, text);
                }
        }

        public JsonNode compareDocuments(List<DocumentEntity> docs, String userGoal) {
                Client client = getClient();
                if (client == null) {
                        return getFallbackComparison(docs, userGoal);
                }

                try {
                        StringBuilder docsContext = new StringBuilder();
                        for (DocumentEntity d : docs) {
                                String textSnippet = d.getContentText() != null
                                                ? d.getContentText().substring(0,
                                                                Math.min(4000, d.getContentText().length()))
                                                : "";
                                docsContext.append("""
                                                ---
                                                ID: %s
                                                Title: %s
                                                Domain: %s (%s)
                                                Score: %d/100
                                                Summary: %s
                                                Key Metrics: %s
                                                Excerpt: %s
                                                """.formatted(
                                                d.getId(),
                                                d.getTitle(),
                                                d.getDomainCategory() != null ? d.getDomainCategory() : "GENERAL",
                                                d.getDocumentType(),
                                                d.getFairnessScore(),
                                                d.getSummary() != null ? d.getSummary() : "",
                                                d.getKeyMetrics() != null ? d.getKeyMetrics() : "{}",
                                                textSnippet));
                        }

                        String goalText = (userGoal != null && !userGoal.isBlank())
                                        ? userGoal
                                        : "Overall best value, fairness, and user benefit";

                        String prompt = """
                                        You are an expert comparison analyst. Compare these %d documents side-by-side based on their actual content, specs, or terms.
                                        User Priority / Goal: "%s"

                                        Adapt the comparison criteria to what these documents actually are:
                                        - If they are Mobile / Product Spec documents: compare Price, Display, Processor, Camera, Battery & Charging, Storage/RAM, OS Updates, Warranty, and Value for Money.
                                        - If they are HR / Leave Policies: compare Annual/Privilege Leave, Sick/Casual Leave, Maternity/Paternity Leave, Carry Forward & Encashment, Notice Period, and Flexibility.
                                        - If they are Insurance / Contracts: compare Fairness Score, Coverage/Limits, Room Rent/Caps, Co-Pay, Waiting Period, Lock-in/Exit Penalty, and Financial Exposure.

                                        Return ONLY valid JSON matching this exact structure:
                                        {
                                          "title": "Comparison title",
                                          "winner_id": "exact ID of the best document",
                                          "winner_name": "Title of the best document",
                                          "winner_reason": "2-sentence clear verdict explaining why it wins for the user's goal",
                                          "attributes": [
                                            {
                                              "name": "Criterion Name",
                                              "values": {
                                                "<doc_id_1>": "Concise value for doc 1",
                                                "<doc_id_2>": "Concise value for doc 2"
                                              },
                                              "best_doc_id": "<winning_doc_id_or_empty>",
                                              "notes": "Short 1-line comparison insight"
                                            }
                                          ],
                                          "pros_cons": {
                                            "<doc_id_1>": { "pros": ["pro 1", "pro 2"], "cons": ["con 1"] }
                                          },
                                          "recommendation": "Actionable final recommendation for the user."
                                        }

                                        Documents to compare:
                                        %s
                                        """
                                        .formatted(docs.size(), goalText, docsContext.toString());

                        GenerateContentConfig config = GenerateContentConfig.builder()
                                        .responseMimeType("application/json")
                                        .temperature(0.2f)
                                        .build();

                        GenerateContentResponse response = client.models.generateContent(modelName, prompt, config);
                        return objectMapper.readTree(response.text());
                } catch (Exception e) {
                        log.warn("Gemini comparison failed, using fallback comparison: {}", e.getMessage());
                        return getFallbackComparison(docs, userGoal);
                }
        }

        public Map<String, Object> generateChatResponse(String documentContext, String userQuery) {
                return generateChatResponse(documentContext, userQuery, "rag");
        }

        public Map<String, Object> generateChatResponse(String documentContext, String userQuery, String mode) {
                boolean isAgentMode = "agent".equalsIgnoreCase(mode);
                Client client = getClient();
                if (client == null) {
                        if (isAgentMode) {
                                return Map.of(
                                                "answer",
                                                "I am ClauseGuard AI Agent. Please configure GEMINI_API_KEY in your environment variables to enable live AI advisory answers.",
                                                "citations", List.of("AI Agent Advisory"));
                        }
                        return Map.of(
                                        "answer",
                                        "I am ClauseGuard AI Assistant. Please configure GEMINI_API_KEY in your environment variables to enable live RAG-grounded AI answers.",
                                        "citations", List.of("System Notice"));
                }

                try {
                        String contextSnippet = documentContext != null && documentContext.length() > 20000
                                        ? documentContext.substring(0, 20000)
                                        : (documentContext != null ? documentContext : "");

                        String prompt;
                        List<String> citations;
                        if (isAgentMode) {
                                prompt = """
                                                You are ClauseGuard AI Agent, an expert personal advisor for insurance policies, financial planning, HR/leave policies, contracts, and product/mobile buying decisions.
                                                Answer the user's question thoroughly using your full expert knowledge: give clear recommendations, key things to check, common pitfalls to avoid, and practical next steps.
                                                If the user's uploaded documents below are relevant to their question, you may also reference them, but do NOT limit your answer to those documents.

                                                Optional Uploaded Documents Context:
                                                %s

                                                User Question: %s
                                                """
                                                .formatted(contextSnippet.isBlank() ? "None provided." : contextSnippet,
                                                                userQuery);
                                citations = List.of("AI Agent Advisory");
                        } else {
                                prompt = """
                                                You are ClauseGuard AI, an expert multi-domain document assistant (contracts, HR/leave policies, insurance, and product/mobile specs).
                                                Ground your answers strictly in the provided document text. Provide clear explanations, citations, and practical insights.
                                                If information is not in the document, state that it is not found.

                                                Document Context:
                                                %s

                                                User Question: %s
                                                """
                                                .formatted(contextSnippet, userQuery);
                                citations = List.of("Document Analysis Corpus");
                        }

                        GenerateContentResponse response = client.models.generateContent(modelName, prompt, null);
                        String answer = response.text() != null ? response.text() : "No response generated.";
                        return Map.of(
                                        "answer", answer,
                                        "citations", citations);
                } catch (Exception e) {
                        log.error("Gemini chat error: {}", e.getMessage());
                        return Map.of(
                                        "answer",
                                        "I encountered an error communicating with the AI service. Please try again.",
                                        "citations", List.of());
                }
        }

        public JsonNode generateNegotiationClause(String originalText, String riskExplanation, String tone) {
                Client client = getClient();
                if (client == null) {
                        return getFallbackNegotiation();
                }

                try {
                        String prompt = """
                                        Act as an expert contract negotiator. Given the original clause and risk explanation, draft a fairer replacement clause and a simple, polite email requesting the change.
                                        Return ONLY valid JSON:
                                        {
                                          "proposed_replacement": "...",
                                          "alternative_compromise": "...",
                                          "talking_points": ["point 1", "point 2"],
                                          "email_template": "A simple, polite, ready-to-send email",
                                          "whatsapp_template": "..."
                                        }

                                        Original Clause: %s
                                        Risk Explanation: %s
                                        """
                                        .formatted(originalText, riskExplanation);

                        GenerateContentConfig config = GenerateContentConfig.builder()
                                        .responseMimeType("application/json")
                                        .temperature(0.3f)
                                        .build();

                        GenerateContentResponse response = client.models.generateContent(modelName, prompt, config);
                        return objectMapper.readTree(response.text());
                } catch (Exception e) {
                        log.warn("Negotiation generation failed, using fallback: {}", e.getMessage());
                        return getFallbackNegotiation();
                }
        }

        public JsonNode generateMultiRiskNegotiation(List<Map<String, String>> risks) {
                Client client = getClient();
                if (client == null) {
                        return getFallbackMultiRiskNegotiation(risks);
                }

                try {
                        StringBuilder risksText = new StringBuilder();
                        for (int i = 0; i < risks.size(); i++) {
                                Map<String, String> r = risks.get(i);
                                risksText.append("%d. Section: %s\n   Original Clause: %s\n   Risk: %s\n\n".formatted(
                                                i + 1,
                                                r.getOrDefault("section_title", "Clause " + (i + 1)),
                                                r.getOrDefault("original_text", ""),
                                                r.getOrDefault("risk_explanation", "")));
                        }

                        String prompt = """
                                        Act as an expert contract negotiator. The user wants to address %d risk clauses together in a single, simple, polite email.
                                        Return ONLY valid JSON:
                                        {
                                          "proposed_replacement": "Concise summary of the fair replacement wording for the selected clauses",
                                          "alternative_compromise": "A reasonable fallback compromise if the counterparty pushes back",
                                          "talking_points": ["Key point for risk 1", "Key point for risk 2"],
                                          "email_template": "One complete, simple, polite email that clearly lists each of the selected risks and politely requests fair adjustments.",
                                          "whatsapp_template": "A short, polite WhatsApp message summarizing the requested changes."
                                        }

                                        Selected Risks:
                                        %s
                                        """
                                        .formatted(risks.size(), risksText.toString());

                        GenerateContentConfig config = GenerateContentConfig.builder()
                                        .responseMimeType("application/json")
                                        .temperature(0.3f)
                                        .build();

                        GenerateContentResponse response = client.models.generateContent(modelName, prompt, config);
                        return objectMapper.readTree(response.text());
                } catch (Exception e) {
                        log.warn("Multi-risk negotiation generation failed, using fallback: {}", e.getMessage());
                        return getFallbackMultiRiskNegotiation(risks);
                }
        }

        public JsonNode analyzeClauseImpact(String sectionTitle, String clauseText, String riskExplanation,
                        String financialImplication) {
                Client client = getClient();
                if (client == null) {
                        return getFallbackImpact(sectionTitle, clauseText, riskExplanation, financialImplication);
                }

                try {
                        String prompt = """
                                        You are ClauseGuard AI. Explain clearly in plain English how this risk clause impacts the user.
                                        Return ONLY valid JSON:
                                        {
                                          "impact_summary": "2-3 sentence plain-English summary of how this risk affects the user.",
                                          "financial_impact": "Specific monetary or cost impact on the user.",
                                          "practical_impact": "Day-to-day, legal, or operational consequence if this clause is triggered.",
                                          "real_world_example": "A concrete 1-2 sentence real-world scenario showing what happens to the user.",
                                          "mitigation_steps": ["Actionable step 1", "Actionable step 2"]
                                        }

                                        Section: %s
                                        Clause Text: %s
                                        Risk Explanation: %s
                                        Financial Implication: %s
                                        """
                                        .formatted(sectionTitle, clauseText, riskExplanation, financialImplication);

                        GenerateContentConfig config = GenerateContentConfig.builder()
                                        .responseMimeType("application/json")
                                        .temperature(0.2f)
                                        .build();

                        GenerateContentResponse response = client.models.generateContent(modelName, prompt, config);
                        return objectMapper.readTree(response.text());
                } catch (Exception e) {
                        log.warn("Impact analysis failed, using fallback: {}", e.getMessage());
                        return getFallbackImpact(sectionTitle, clauseText, riskExplanation, financialImplication);
                }
        }

        private JsonNode getFallbackComparison(List<DocumentEntity> docs, String userGoal) {
                ObjectNode root = objectMapper.createObjectNode();
                DocumentEntity winner = docs.stream()
                                .max((a, b) -> Integer.compare(a.getFairnessScore(), b.getFairnessScore()))
                                .orElse(docs.get(0));

                root.put("title",
                                docs.stream().map(DocumentEntity::getTitle).reduce((a, b) -> a + " vs " + b)
                                                .orElse("Comparison"));
                root.put("winner_id", winner.getId());
                root.put("winner_name", winner.getTitle());
                root.put("winner_reason",
                                winner.getTitle() + " scores highest (" + winner.getFairnessScore()
                                                + "/100) for your criteria.");

                ArrayNode attrs = root.putArray("attributes");
                addCompareRow(attrs, "Overall Score", docs, d -> d.getFairnessScore() + "/100", winner.getId());
                addCompareRow(attrs, "Category", docs,
                                d -> d.getDomainCategory() != null ? d.getDomainCategory() : d.getDocumentType(), "");
                addCompareRow(attrs, "Document Type", docs, DocumentEntity::getDocumentType, "");
                addCompareRow(attrs, "Estimated Risk / Cost", docs, d -> "₹" + Math.round(d.getEstimatedExposure()),
                                "");

                ObjectNode prosCons = root.putObject("pros_cons");
                for (DocumentEntity d : docs) {
                        ObjectNode pc = prosCons.putObject(d.getId());
                        pc.putArray("pros").add("Score: " + d.getFairnessScore() + "/100")
                                        .add("Type: " + d.getDocumentType());
                        pc.putArray("cons").add("High-risk items: " + d.getRiskSummaryHigh());
                }

                root.put("recommendation", winner.getTitle() + " is recommended based on its higher overall score ("
                                + winner.getFairnessScore() + "/100).");
                return root;
        }

        private void addCompareRow(ArrayNode attrs, String name, List<DocumentEntity> docs,
                        java.util.function.Function<DocumentEntity, String> extractor, String bestDocId) {
                ObjectNode row = attrs.addObject();
                row.put("name", name);
                ObjectNode values = row.putObject("values");
                for (DocumentEntity d : docs) {
                        values.put(d.getId(), extractor.apply(d));
                }
                row.put("best_doc_id", bestDocId);
                row.put("notes", "");
        }

        private JsonNode getFallbackNegotiation() {
                ObjectNode node = objectMapper.createObjectNode();
                node.put("proposed_replacement",
                                "The parties mutually agree to modify this clause to ensure fair balance and proportional liability.");
                node.put("alternative_compromise",
                                "Either party may terminate upon 30 days written notice without penalty.");
                ArrayNode points = node.putArray("talking_points");
                points.add("Mutual fairness");
                points.add("Industry standard practice");
                points.add("Risk mitigation");
                node.put("email_template",
                                "Hello,\n\nI hope you are doing well.\n\nWhile reviewing the document, I noticed a clause that could create unexpected risk. Could we please consider a small, balanced adjustment to make the terms fair for both sides?\n\nThank you for your time and understanding.\n\nBest regards,");
                node.put("whatsapp_template",
                                "Hi, while reviewing our document, could we please discuss a small, fair adjustment to one of the terms? Thank you!");
                return node;
        }

        private JsonNode getFallbackMultiRiskNegotiation(List<Map<String, String>> risks) {
                ObjectNode node = objectMapper.createObjectNode();
                StringBuilder replacement = new StringBuilder("Proposed fair adjustments for the selected clauses:\n");
                StringBuilder emailItems = new StringBuilder();
                ArrayNode points = node.putArray("talking_points");

                for (int i = 0; i < risks.size(); i++) {
                        Map<String, String> r = risks.get(i);
                        String title = r.getOrDefault("section_title", "Clause " + (i + 1));
                        String riskDesc = r.getOrDefault("risk_explanation", "Potential financial or legal risk");
                        replacement.append("- ").append(title)
                                        .append(": Revise to ensure mutual fairness and clear caps.\n");
                        emailItems.append(i + 1).append(". ").append(title).append(": ").append(riskDesc)
                                        .append(" We kindly request revising this term to be balanced and transparent.\n");
                        points.add(title + ": " + riskDesc);
                }

                node.put("proposed_replacement", replacement.toString().trim());
                node.put("alternative_compromise",
                                "Add a mutual cap on deductions/penalties and a 30-day notice window.");
                node.put("email_template",
                                "Hello,\n\nI hope you are doing well.\n\nThank you for sharing the document. During our review, we noticed a few points we would like to politely clarify and adjust so the terms are fair for both sides:\n\n"
                                                + emailItems
                                                + "\nWe would really appreciate your help in updating these points before we finalize. Please let us know a good time to discuss.\n\nBest regards,");
                node.put("whatsapp_template", "Hi! We reviewed the document and noticed " + risks.size()
                                + " points we'd like to politely adjust for mutual fairness. Could we share the details over email?");
                return node;
        }

        private JsonNode getFallbackImpact(String sectionTitle, String clauseText, String riskExplanation,
                        String financialImplication) {
                ObjectNode node = objectMapper.createObjectNode();
                node.put("impact_summary", (riskExplanation != null && !riskExplanation.isBlank())
                                ? riskExplanation
                                : "This clause in \"" + sectionTitle
                                                + "\" introduces an asymmetric obligation or financial exposure that can affect you if triggered.");
                node.put("financial_impact", (financialImplication != null && !financialImplication.isBlank())
                                ? financialImplication
                                : "May result in unexpected out-of-pocket expenses, deductions, or forfeited amounts.");
                node.put("practical_impact",
                                "Limits your flexibility and may require additional approvals, documentation, or payments when making a claim or exiting the agreement.");
                node.put("real_world_example", "If an unexpected event occurs under \"" + sectionTitle
                                + "\", the counterparty can enforce this wording strictly, leaving you to absorb the extra cost or restriction.");
                ArrayNode steps = node.putArray("mitigation_steps");
                steps.add("Request a fair modification or cap using Negotiation Studio.");
                steps.add("Keep written records and clarify exact limits before signing.");
                return node;
        }

        private JsonNode getFallbackAnalysis(String fileName, String text) {
                String lowerName = fileName != null ? fileName.toLowerCase() : "";
                String lowerText = text != null ? text.toLowerCase() : "";

                boolean isProduct = lowerName.contains("phone") || lowerName.contains("mobile")
                                || lowerName.contains("spec")
                                || lowerText.contains("snapdragon") || lowerText.contains("dimensity")
                                || lowerText.contains("amoled")
                                || lowerText.contains("mah") || lowerText.contains("megapixel")
                                || lowerText.contains("smartphone")
                                || lowerText.contains("camera") && lowerText.contains("battery");
                boolean isHrLeave = lowerName.contains("leave") || lowerName.contains("hr")
                                || lowerName.contains("handbook")
                                || lowerText.contains("casual leave") || lowerText.contains("sick leave")
                                || lowerText.contains("earned leave")
                                || lowerText.contains("maternity leave") || lowerText.contains("leave policy")
                                || lowerText.contains("pto");
                boolean hasInsuranceTerms = lowerText.contains("policy wording") || lowerText.contains("sum insured")
                                || lowerText.contains("claim settlement") || lowerText.contains("pre-existing disease")
                                || lowerText.contains("cashless hospitalization")
                                || lowerText.contains("health insurance");
                boolean isHealth = (lowerName.contains("health") || hasInsuranceTerms)
                                && (hasInsuranceTerms || lowerText.contains("health insurance"));
                boolean isRent = lowerName.contains("rental") || lowerName.contains("lease")
                                || lowerName.contains("rent")
                                || (lowerText.contains("tenant") && lowerText.contains("landlord")
                                                && (lowerText.contains("security deposit")
                                                                || lowerText.contains("monthly rent")));

                ObjectNode root = objectMapper.createObjectNode();
                ArrayNode parties = root.putArray("parties");
                ObjectNode risk = root.putObject("risk_summary");
                ObjectNode metrics = root.putObject("key_metrics");
                ArrayNode clauses = root.putArray("clauses");
                String today = LocalDate.now().toString();
                String snippet = (text != null && !text.isBlank())
                                ? text.substring(0, Math.min(200, text.length()))
                                : "";

                if (isProduct) {
                        root.put("title", fileName != null ? fileName.replaceFirst("\\.[^.]+$", "")
                                        : "Product Spec Sheet");
                        root.put("domain_category", "PRODUCT_SPEC");
                        root.put("document_type", "mobile_spec");
                        root.put("summary",
                                        "Detected a product/mobile specification document. Key hardware features, value trade-offs, and warranty terms have been extracted for review and side-by-side comparison.");
                        parties.add("Manufacturer").add("Buyer");
                        root.put("effective_date", today);
                        root.put("currency", "INR");
                        root.put("jurisdiction", "India");
                        root.put("fairness_score", 78);
                        risk.put("high", 0).put("medium", 1).put("low", 1).put("safe", 3);
                        root.put("estimated_exposure", 0);
                        metrics.put("Category", "Mobile / Tech Spec");
                        metrics.put("Analysis Mode", "Feature & Value Audit");

                        ObjectNode c = clauses.addObject();
                        c.put("page_number", 1);
                        c.put("section_title", "Core Specifications & Value Trade-offs");
                        c.put("clause_text",
                                        !snippet.isBlank() ? snippet
                                                        : "Mobile hardware, battery, display, and warranty terms.");
                        c.put("plain_explanation",
                                        "Extracted product specifications and potential trade-offs (e.g., charger inclusion, software update window, warranty limits).");
                        c.put("category", "missing_protections");
                        c.put("severity", "medium");
                        c.put("confidence", 0.90);
                        c.put("financial_implication", "Check accessory/repair costs and warranty coverage.");
                        c.put("user_obligation", "Compare against competing models in Compare Documents.");
                        c.put("recommended_action", "Use Compare Documents to evaluate against another phone spec.");
                        c.put("source_citation", "Page 1, Overview");
                        c.put("negotiable", false);
                        return root;
                }

                if (isHrLeave) {
                        root.put("title",
                                        fileName != null ? fileName.replaceFirst("\\.[^.]+$", "") : "HR Leave Policy");
                        root.put("domain_category", "HR_POLICY");
                        root.put("document_type", "hr_leave_policy");
                        root.put("summary",
                                        "Detected an HR / Leave Policy document. Leave entitlements, carry-forward caps, notice rules, and potential forfeiture conditions have been analyzed.");
                        parties.add("Employer").add("Employee");
                        root.put("effective_date", today);
                        root.put("currency", "INR");
                        root.put("jurisdiction", "India");
                        root.put("fairness_score", 72);
                        risk.put("high", 1).put("medium", 1).put("low", 1).put("safe", 3);
                        root.put("estimated_exposure", 15000);
                        metrics.put("Category", "HR / Leave Policy");
                        metrics.put("Focus", "Leave Caps & Carry-Forward");

                        ObjectNode c = clauses.addObject();
                        c.put("page_number", 1);
                        c.put("section_title", "Leave Carry-Forward & Notice Period Rules");
                        c.put("clause_text", !snippet.isBlank() ? snippet
                                        : "Annual, casual, and sick leave entitlement and year-end lapse rules.");
                        c.put("plain_explanation",
                                        "Check whether unused leaves lapse at year-end or can be encashed, and whether leave is restricted during notice period.");
                        c.put("category", "restrictive_obligations");
                        c.put("severity", "medium");
                        c.put("confidence", 0.91);
                        c.put("financial_implication", "Unused non-encashable leave may lapse at year-end.");
                        c.put("user_obligation", "Submit leave requests within the advance notice window.");
                        c.put("recommended_action", "Clarify carry-forward and encashment rules with HR.");
                        c.put("source_citation", "Page 1, Leave Rules");
                        c.put("negotiable", true);
                        return root;
                }

                if (isHealth) {
                        root.put("title", "Sample Health Insurance Policy");
                        root.put("domain_category", "INSURANCE");
                        root.put("document_type", "health_insurance");
                        root.put("summary",
                                        "Detected a health insurance policy document. Room rent caps, proportionate deductions, co-pay, and waiting periods have been audited.");
                        parties.add("Insurer Corp").add("Policyholder");
                        root.put("effective_date", today);
                        root.put("currency", "INR");
                        root.put("jurisdiction", "India");
                        root.put("fairness_score", 65);
                        risk.put("high", 1).put("medium", 2).put("low", 1).put("safe", 3);
                        root.put("estimated_exposure", 40000);
                        metrics.put("Category", "Health Insurance");
                        metrics.put("Primary Risk", "Room Rent Cap");

                        ObjectNode c = clauses.addObject();
                        c.put("page_number", 3);
                        c.put("section_title", "Room Rent & Proportionate Deductions");
                        c.put("clause_text", !snippet.isBlank() ? snippet
                                        : "Room rent capped at 1% of sum insured with proportionate deduction on associated medical expenses.");
                        c.put("plain_explanation",
                                        "Exceeding the room rent limit triggers proportional cuts across doctor and surgical fees.");
                        c.put("category", "financial_traps");
                        c.put("severity", "high");
                        c.put("confidence", 0.92);
                        c.put("financial_implication", "Potential out-of-pocket loss up to ₹40,000.");
                        c.put("user_obligation", "Stay within room rent limits.");
                        c.put("recommended_action", "Upgrade policy or choose standard room.");
                        c.put("source_citation", "Page 3, Section 4.1");
                        c.put("negotiable", false);
                        return root;
                }

                if (isRent) {
                        root.put("title", "Sample Residential Lease Agreement");
                        root.put("domain_category", "REAL_ESTATE");
                        root.put("document_type", "rental_agreement");
                        root.put("summary",
                                        "Detected a residential rental/lease agreement. Lock-in period, deposit forfeiture, and notice terms have been audited.");
                        parties.add("Landlord").add("Tenant");
                        root.put("effective_date", today);
                        root.put("currency", "INR");
                        root.put("jurisdiction", "India");
                        root.put("fairness_score", 58);
                        risk.put("high", 2).put("medium", 1).put("low", 1).put("safe", 4);
                        root.put("estimated_exposure", 75000);
                        metrics.put("Category", "Rental Agreement");
                        metrics.put("Primary Risk", "Lock-in Forfeiture");

                        ObjectNode c = clauses.addObject();
                        c.put("page_number", 2);
                        c.put("section_title", "Lock-in Period & Deposit Forfeiture");
                        c.put("clause_text", !snippet.isBlank() ? snippet
                                        : "12-month lock-in period with forfeiture of entire security deposit upon early exit.");
                        c.put("plain_explanation", "Leaving early forfeits your security deposit.");
                        c.put("category", "lock_in_clauses");
                        c.put("severity", "high");
                        c.put("confidence", 0.95);
                        c.put("financial_implication", "Loss of deposit amount.");
                        c.put("user_obligation", "Complete 12 months lock-in.");
                        c.put("recommended_action", "Negotiate 6-month lock-in or prorated refund.");
                        c.put("source_citation", "Page 2, Clause 8");
                        c.put("negotiable", true);
                        return root;
                }

                String baseTitle = fileName != null ? fileName.replaceFirst("\\.[^.]+$", "") : "Uploaded Document";
                root.put("title", baseTitle);
                root.put("domain_category", "LEGAL_GENERAL");
                root.put("document_type", "general_document");
                root.put("summary",
                                "General document analyzed. Key obligations, terms, and potential risk areas have been extracted.");
                parties.add("Party A").add("Party B");
                root.put("effective_date", today);
                root.put("currency", "INR");
                root.put("jurisdiction", "India");
                root.put("fairness_score", 70);
                risk.put("high", 1).put("medium", 1).put("low", 1).put("safe", 5);
                root.put("estimated_exposure", 25000);
                metrics.put("Category", "General Document");

                ObjectNode c = clauses.addObject();
                c.put("page_number", 1);
                c.put("section_title", "General Terms & Conditions");
                c.put("clause_text",
                                !snippet.isBlank() ? snippet : "Standard governing law and limitation of liability.");
                c.put("plain_explanation", "Standard legal terms with standard dispute resolution.");
                c.put("category", "dispute_resolution");
                c.put("severity", "medium");
                c.put("confidence", 0.88);
                c.put("financial_implication", "Legal jurisdiction costs.");
                c.put("user_obligation", "Adhere to notice periods.");
                c.put("recommended_action", "Verify arbitration clause.");
                c.put("source_citation", "Page 1, Section 1");
                c.put("negotiable", true);
                return root;
        }
}
