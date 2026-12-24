package com.clauseguard;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

import static org.hamcrest.Matchers.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@TestPropertySource(properties = {
        "spring.datasource.url=jdbc:h2:mem:clauseguard_test;MODE=PostgreSQL;DATABASE_TO_LOWER=TRUE",
        "spring.datasource.username=sa",
        "spring.datasource.password=",
        "app.gemini.api-key="
})
class ApiIntegrationTest {

    @Autowired
    private WebApplicationContext context;

    private MockMvc mockMvc;

    @BeforeEach
    void setup() {
        mockMvc = MockMvcBuilders.webAppContextSetup(context).build();
    }

    @Test
    void healthAndDashboardReturnSeededData() throws Exception {
        mockMvc.perform(get("/api/health"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("ok"));

        mockMvc.perform(get("/api/dashboard"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.total_documents").value(greaterThanOrEqualTo(2)))
                .andExpect(jsonPath("$.risk_summary.high").value(greaterThanOrEqualTo(2)))
                .andExpect(jsonPath("$.recent_documents").isArray());
    }

    @Test
    void documentsClausesAndUploadWork() throws Exception {
        mockMvc.perform(get("/api/documents/doc-health-01/clauses"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(greaterThanOrEqualTo(1))))
                .andExpect(jsonPath("$[0].document_id").value("doc-health-01"));

        mockMvc.perform(post("/api/documents/upload")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\":\"Test Rental Lease\",\"pasted_text\":\"Landlord and Tenant agree to a monthly rent of Rs 25,000 and security deposit of Rs 1,00,000 with a 12 month lock-in period.\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").isNotEmpty())
                .andExpect(jsonPath("$.document_type").value("rental_agreement"));

        mockMvc.perform(post("/api/documents/upload")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\":\"Galaxy S25 Spec\",\"pasted_text\":\"Snapdragon processor, 5000 mAh battery, 120Hz AMOLED, 50MP camera.\"}"))
                .andExpect(status().isUnsupportedMediaType())
                .andExpect(jsonPath("$.error").value(containsString("health insurance")));

        mockMvc.perform(post("/api/documents/upload")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\":\"Company Leave Policy\",\"pasted_text\":\"Employees get 18 annual leave and 12 casual leave days with 5 days carry forward.\"}"))
                .andExpect(status().isUnsupportedMediaType())
                .andExpect(jsonPath("$.error").value(containsString("rental agreement")));

        mockMvc.perform(get("/api/documents/doc-health-01/file"))
                .andExpect(status().isOk())
                .andExpect(content().contentType(MediaType.APPLICATION_PDF))
                .andExpect(header().string("Content-Disposition", containsString(".pdf")));

        MockMultipartFile auditReportFile = new MockMultipartFile(
                "file",
                "Tenarai_Resume_Format_audit_report.txt",
                MediaType.TEXT_PLAIN_VALUE,
                "ClauseGuard AI - Audit Report\nDocument: Tenarai Resume Format".getBytes()
        );
        mockMvc.perform(multipart("/api/documents/validate").file(auditReportFile))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.is_supported").value(false));

        mockMvc.perform(post("/api/documents/compare")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"document_ids\":[\"doc-health-01\",\"doc-health-02\"],\"user_goal\":\"Lowest out of pocket\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.winner_id").isNotEmpty())
                .andExpect(jsonPath("$.attributes").isArray());

        mockMvc.perform(get("/api/documents/doc-health-01/report"))
                .andExpect(status().isOk())
                .andExpect(content().contentType(MediaType.APPLICATION_PDF))
                .andExpect(header().string("Content-Disposition", containsString("attachment; filename=")));
    }

    @Test
    void simulationNegotiationAndChatWork() throws Exception {
        mockMvc.perform(post("/api/simulations")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"document_id\":\"doc-health-01\",\"scenario_type\":\"health_insurance\",\"input_params\":{\"hospitalBill\":180000}}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.output_results.estimated_payout").isNumber());

        mockMvc.perform(post("/api/negotiations/generate")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"clause_id\":\"clause-h-1\",\"original_text\":\"Room rent cap\",\"risk_explanation\":\"High cost\",\"tone\":\"polite\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.proposed_replacement").isNotEmpty())
                .andExpect(jsonPath("$.talking_points").isArray());

        mockMvc.perform(post("/api/chat")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"document_id\":\"doc-health-01\",\"query\":\"What is the room rent cap?\",\"mode\":\"rag\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.answer").isNotEmpty());

        mockMvc.perform(post("/api/chat")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"query\":\"Suggest the best health policy features to check\",\"mode\":\"agent\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.answer").isNotEmpty())
                .andExpect(jsonPath("$.citations[0]").value("AI Agent Advisory"));
    }
}
