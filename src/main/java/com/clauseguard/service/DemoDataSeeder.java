package com.clauseguard.service;

import com.clauseguard.model.ClauseEntity;
import com.clauseguard.model.DeadlineEntity;
import com.clauseguard.model.DocumentEntity;
import com.clauseguard.model.NotificationEntity;
import com.clauseguard.repository.ClauseRepository;
import com.clauseguard.repository.DeadlineRepository;
import com.clauseguard.repository.DocumentRepository;
import com.clauseguard.repository.NotificationRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

import java.time.Instant;
import java.time.LocalDate;

@Component
@RequiredArgsConstructor
public class DemoDataSeeder implements CommandLineRunner {

    private final DocumentRepository documentRepository;
    private final ClauseRepository clauseRepository;
    private final DeadlineRepository deadlineRepository;
    private final NotificationRepository notificationRepository;

    @Override
    public void run(String... args) {
        if (documentRepository.countByIsDemo(1) > 0) {
            return;
        }

        String now = Instant.now().toString();

        documentRepository.save(DocumentEntity.builder()
                .id("doc-health-01")
                .title("Care Supreme Health Shield - 10L")
                .fileName("Care_Supreme_Health_Policy_2026.pdf")
                .fileSize(2450000)
                .mimeType("application/pdf")
                .documentType("health_insurance")
                .domainCategory("INSURANCE")
                .summary("Health insurance policy with a 1% per day room rent cap and proportionate deductions on associated medical charges.")
                .keyMetrics("{\"Sum Insured\":\"₹10,00,000\",\"Room Rent Cap\":\"1% / day (₹10,000)\",\"Proportionate Deduction\":\"Yes\",\"Co-Pay\":\"10%\"}")
                .status("audited")
                .fairnessScore(64)
                .riskSummaryHigh(2)
                .riskSummaryMedium(3)
                .riskSummaryLow(1)
                .riskSummarySafe(4)
                .estimatedExposure(45000)
                .parties("[\"Apex Health Insurance Ltd.\",\"Policyholder (Rajesh Kumar)\"]")
                .effectiveDate("2026-04-01")
                .currency("INR")
                .jurisdiction("India")
                .createdAt(now)
                .updatedAt(now)
                .isDemo(1)
                .contentText("CARE SUPREME HEALTH SHIELD POLICY DOCUMENT... Section 4.2: Room Rent Restriction. The room rent in hospital is capped at 1% of Sum Insured per day. If a room with higher rent is opted, all associated medical expenses (surgeon fees, ICU, diagnostics) will undergo proportionate deduction in the exact ratio of eligible room rent to actual room rent.")
                .build());

        clauseRepository.save(ClauseEntity.builder()
                .id("clause-h-1")
                .documentId("doc-health-01")
                .pageNumber(4)
                .sectionTitle("Section 4.2 - Room Rent & Proportionate Deductions")
                .clauseText("The room rent in hospital is capped at 1% of Sum Insured per day. If a room with higher rent is opted, all associated medical expenses (surgeon fees, ICU, diagnostics) will undergo proportionate deduction in the exact ratio of eligible room rent to actual room rent.")
                .plainExplanation("If your room rent exceeds 1% of your sum insured (₹10,000/day for a 10L policy), the insurer will cut not just the room rent difference, but also percentage-based deductions across doctor fees, medicines, and surgical charges.")
                .category("financial_traps")
                .severity("high")
                .confidence(0.98)
                .financialImplication("Potential out-of-pocket loss of ₹30,000 - ₹75,000 per hospitalization depending on room category.")
                .userObligation("Opt for a standard single private room or ICU within the 1% cap.")
                .recommendedAction("Request waiver of proportionate deductions rider or upgrade to private room rider.")
                .sourceCitation("Page 4, Section 4.2, Paragraph 1")
                .negotiable(false)
                .build());

        documentRepository.save(DocumentEntity.builder()
                .id("doc-health-02")
                .title("Apex Gold Shield Health Policy - 15L")
                .fileName("Apex_Gold_Shield_Policy_2026.pdf")
                .fileSize(3100000)
                .mimeType("application/pdf")
                .documentType("health_insurance")
                .domainCategory("INSURANCE")
                .summary("Health insurance policy with a 1% per day room rent cap and proportionate deductions on associated medical charges.")
                .keyMetrics("{\"Sum Insured\":\"₹10,00,000\",\"Room Rent Cap\":\"1% / day (₹10,000)\",\"Proportionate Deduction\":\"Yes\",\"Co-Pay\":\"10%\"}")
                .status("audited")
                .fairnessScore(88)
                .riskSummaryHigh(0)
                .riskSummaryMedium(1)
                .riskSummaryLow(2)
                .riskSummarySafe(7)
                .estimatedExposure(10000)
                .parties("[\"Apex Health Insurance Ltd.\",\"Policyholder\"]")
                .effectiveDate("2026-04-01")
                .currency("INR")
                .jurisdiction("India")
                .createdAt(now)
                .updatedAt(now)
                .isDemo(1)
                .contentText("APEX GOLD SHIELD POLICY... Single Private A/C Room covered without proportionate deduction. 10% co-pay applies only for policyholders above age 65.")
                .build());

        clauseRepository.save(ClauseEntity.builder()
                .id("clause-h-2")
                .documentId("doc-health-02")
                .pageNumber(2)
                .sectionTitle("Section 2.1 - Single Private Room Benefit")
                .clauseText("All Single Private A/C rooms are covered at actuals with zero proportionate deductions on associated medical charges.")
                .plainExplanation("No room rent cap or proportionate deduction penalty applies for standard single private rooms.")
                .category("missing_protections")
                .severity("safe")
                .confidence(0.97)
                .financialImplication("Saves up to ₹50,000 on major hospitalizations.")
                .userObligation("Choose Single Private A/C room or lower.")
                .recommendedAction("No action needed; favorable term.")
                .sourceCitation("Page 2, Section 2.1")
                .negotiable(false)
                .build());

        deadlineRepository.save(DeadlineEntity.builder()
                .id("dl-1")
                .documentId("doc-health-01")
                .documentTitle("Care Supreme Health Shield - 10L")
                .title("Insurance Free-Look Period Expiry")
                .deadlineType("free_look")
                .dueDate(LocalDate.now().plusDays(7).toString())
                .reminderDays("[7,3,1]")
                .status("active")
                .sourceClause("15-day free-look cancellation window from policy receipt date.")
                .build());

        notificationRepository.save(NotificationEntity.builder()
                .id("notif-1")
                .title("Free-Look Period Warning")
                .message("Your 15-day free-look cancellation window for Care Supreme Health Shield expires in 7 days.")
                .type("deadline")
                .read(false)
                .createdAt(now)
                .linkTo("/deadlines")
                .build());
    }
}
