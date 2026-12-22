# ClauseGuard AI — Backend Implementation Guide (Java 25 + Spring Boot 4 + Cloud PostgreSQL + Gemini API)

This guide covers the complete end-to-end backend implementation for **ClauseGuard AI**, covering all five core features:
1. **PDF Ingestion & Split-Screen Red-Flag Mapper (with Fairness Score)**
2. **"What-If" Financial Bill Simulator (Deterministic Payout & Out-of-Pocket Math)**
3. **Side-by-Side Multi-Policy Comparator**
4. **1-Click Negotiation & Counter-Clause Storage/Generation**
5. **Signed Policy Vault & Scheduled Email Deadline Watchdog**

---

## Step 1: Cloud PostgreSQL Setup (Neon.tech or Supabase — Zero Local Install)

1. Go to [Neon.tech](https://neon.tech) or [Supabase.com](https://supabase.com) and sign up for a free account.
2. Create a new project named **`clauseguard-db`**.
3. Copy your PostgreSQL connection details (Host, Port `5432`, Database Name, Username, Password).
4. Format your JDBC URL for Spring Boot:
   ```text
   jdbc:postgresql://<YOUR_CLOUD_HOST>:5432/<YOUR_DB_NAME>?sslmode=require
   ```
5. *(Optional)* Every teammate can share this exact connection string in their environment variables so sample policies uploaded by one developer are immediately available to everyone.

---

## Step 2: Spring Boot Project Initialization & `pom.xml`

Create a Maven project using **Java 25** and **Spring Boot 4.2.0** (via [start.spring.io](https://start.spring.io) or IntelliJ IDEA) with the following `pom.xml`:

```xml
<?xml version="1.0" encoding="UTF-8"?>
<project xmlns="http://maven.apache.org/POM/4.0.0"
         xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
         xsi:schemaLocation="http://maven.apache.org/POM/4.0.0 https://maven.apache.org/xsd/maven-4.0.0.xsd">
    <modelVersion>4.0.0</modelVersion>

    <parent>
        <groupId>org.springframework.boot</groupId>
        <artifactId>spring-boot-starter-parent</artifactId>
        <version>4.2.0</version>
        <relativePath/>
    </parent>

    <groupId>com.clauseguard</groupId>
    <artifactId>clauseguard-backend</artifactId>
    <version>0.0.1-SNAPSHOT</version>
    <name>clauseguard-backend</name>

    <properties>
        <java.version>25</java.version>
    </properties>

    <dependencies>
        <!-- Spring Web & JPA -->
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-web</artifactId>
        </dependency>
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-data-jpa</artifactId>
        </dependency>

        <!-- Cloud PostgreSQL Driver -->
        <dependency>
            <groupId>org.postgresql</groupId>
            <artifactId>postgresql</artifactId>
            <scope>runtime</scope>
        </dependency>

        <!-- Apache PDFBox for Page-by-Page Text Extraction -->
        <dependency>
            <groupId>org.apache.pdfbox</groupId>
            <artifactId>pdfbox</artifactId>
            <version>3.0.8</version>
        </dependency>

        <!-- Official Google Gemini Java SDK -->
        <dependency>
            <groupId>com.google.genai</groupId>
            <artifactId>google-genai</artifactId>
            <version>2.7.0</version>
        </dependency>

        <!-- Spring Mail for Deadline Watchdog Alerts -->
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-mail</artifactId>
        </dependency>

        <!-- Lombok -->
        <dependency>
            <groupId>org.projectlombok</groupId>
            <artifactId>lombok</artifactId>
            <optional>true</optional>
        </dependency>
    </dependencies>

    <build>
        <plugins>
            <plugin>
                <groupId>org.springframework.boot</groupId>
                <artifactId>spring-boot-maven-plugin</artifactId>
            </plugin>
        </plugins>
    </build>
</project>
```

---

## Step 3: Application Configuration (`application.yml`)

Create `src/main/resources/application.yml`:

```yaml
server:
  port: 8080

spring:
  datasource:
    url: ${DB_URL:jdbc:postgresql://your-host.neon.tech:5432/clauseguard?sslmode=require}
    username: ${DB_USER:your_user}
    password: ${DB_PASSWORD:your_password}
    driver-class-name: org.postgresql.Driver
  jpa:
    hibernate:
      ddl-auto: update
    show-sql: false
    properties:
      hibernate:
        dialect: org.hibernate.dialect.PostgreSQLDialect
  servlet:
    multipart:
      max-file-size: 25MB
      max-request-size: 25MB
  mail:
    host: ${SMTP_HOST:sandbox.smtp.mailtrap.io}
    port: ${SMTP_PORT:2525}
    username: ${SMTP_USER:your_mailtrap_user}
    password: ${SMTP_PASS:your_mailtrap_pass}
    properties:
      mail:
        smtp:
          auth: true
          starttls:
            enable: true

app:
  storage:
    upload-dir: ./uploads
  gemini:
    api-key: ${GEMINI_API_KEY}
    model: gemini-4-hydrogen
```

Enable scheduling on your main Spring Boot entry point (`ClauseGuardApplication.java`):

```java
package com.clauseguard;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
public class ClauseGuardApplication {
    public static void main(String[] args) {
        SpringApplication.run(ClauseGuardApplication.class, args);
    }
}
```

---

## Step 4: Project Folder Structure

```text
src/main/java/com/clauseguard/
├── ClauseGuardApplication.java
├── config/
│   └── CorsConfig.java
├── model/
│   ├── PolicyDocument.java
│   ├── RedFlagClause.java
│   └── VaultDeadline.java
├── repository/
│   ├── PolicyDocumentRepository.java
│   ├── RedFlagClauseRepository.java
│   └── VaultDeadlineRepository.java
├── dto/
│   ├── AuditResponseDto.java
│   ├── SimulationRequestDto.java
│   ├── SimulationResponseDto.java
│   ├── CompareRequestDto.java
│   └── VaultActivateRequestDto.java
├── service/
│   ├── PdfExtractionService.java
│   ├── GeminiAiService.java
│   ├── DocumentAuditService.java
│   ├── FinancialSimulatorService.java
│   ├── PolicyComparatorService.java
│   └── DeadlineWatchdogService.java
└── controller/
    ├── DocumentController.java
    └── VaultController.java
```

---

## Step 5: CORS Configuration (`config/CorsConfig.java`)

Allow your React/Vite frontend (`http://localhost:5173`) to call all REST endpoints seamlessly:

```java
package com.clauseguard.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.CorsRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

@Configuration
public class CorsConfig implements WebMvcConfigurer {
    @Override
    public void addCorsMappings(CorsRegistry registry) {
        registry.addMapping("/api/**")
                .allowedOrigins("http://localhost:5173", "http://localhost:3000")
                .allowedMethods("GET", "POST", "PUT", "DELETE", "OPTIONS")
                .allowedHeaders("*");
    }
}
```

---

## Step 6: JPA Database Entities & Repositories

### 6.1 `PolicyDocument.java`
Stores the uploaded PDF metadata, overall Fairness Score, and extracted JSON rules for simulation and comparison.

```java
package com.clauseguard.model;

import com.fasterxml.jackson.annotation.JsonManagedReference;
import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Entity
@Table(name = "policy_documents")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class PolicyDocument {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    private String fileName;
    private String docType; // INSURANCE, LEASE, CONTRACT
    private String storagePath;
    private Integer fairnessScore;

    @Column(columnDefinition = "TEXT")
    private String summary;

    // Stores extracted numeric rules (roomRentCap, coPayPercent, etc.) as JSON
    @Column(columnDefinition = "TEXT")
    private String simulationRulesJson;

    private boolean savedInVault;
    private String ownerEmail;
    private LocalDateTime uploadedAt;

    @OneToMany(mappedBy = "document", cascade = CascadeType.ALL, orphanRemoval = true)
    @JsonManagedReference
    @Builder.Default
    private List<RedFlagClause> redFlags = new ArrayList<>();

    @OneToMany(mappedBy = "document", cascade = CascadeType.ALL, orphanRemoval = true)
    @JsonManagedReference
    @Builder.Default
    private List<VaultDeadline> deadlines = new ArrayList<>();
}
```

### 6.2 `RedFlagClause.java`
Stores each flagged trap with exact page coordinates, verbatim quote (for PDF highlighting), plain-English explanation, and 1-click negotiation counter-clause.

```java
package com.clauseguard.model;

import com.fasterxml.jackson.annotation.JsonBackReference;
import jakarta.persistence.*;
import lombok.*;
import java.util.UUID;

@Entity
@Table(name = "red_flag_clauses")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class RedFlagClause {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    private String category; // FINANCIAL_TRAP, LOCK_IN, EXCLUSION
    private String severity; // HIGH, MEDIUM, LOW
    private Integer pageNumber;

    @Column(columnDefinition = "TEXT")
    private String exactQuote;

    @Column(columnDefinition = "TEXT")
    private String plainExplanation;

    @Column(columnDefinition = "TEXT")
    private String counterClause;

    @Column(columnDefinition = "TEXT")
    private String negotiationMessage;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "document_id")
    @JsonBackReference
    private PolicyDocument document;
}
```

### 6.3 `VaultDeadline.java`
Tracks notice periods, free-look windows, and renewal deadlines for the automated cron watchdog.

```java
package com.clauseguard.model;

import com.fasterxml.jackson.annotation.JsonBackReference;
import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDate;
import java.util.UUID;

@Entity
@Table(name = "vault_deadlines")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class VaultDeadline {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    private String title;
    private LocalDate deadlineDate;
    private boolean alertSent;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "document_id")
    @JsonBackReference
    private PolicyDocument document;
}
```

### 6.4 Repositories (`repository/`)

```java
// PolicyDocumentRepository.java
package com.clauseguard.repository;

import com.clauseguard.model.PolicyDocument;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.UUID;

public interface PolicyDocumentRepository extends JpaRepository<PolicyDocument, UUID> {
    List<PolicyDocument> findBySavedInVaultTrue();
}
```

```java
// VaultDeadlineRepository.java
package com.clauseguard.repository;

import com.clauseguard.model.VaultDeadline;
import org.springframework.data.jpa.repository.JpaRepository;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

public interface VaultDeadlineRepository extends JpaRepository<VaultDeadline, UUID> {
    List<VaultDeadline> findByAlertSentFalseAndDeadlineDateLessThanEqual(LocalDate targetDate);
}
```

---

## Step 7: DTOs (`dto/`)

```java
// SimulationRequestDto.java
package com.clauseguard.dto;

public record SimulationRequestDto(
        double totalBillAmount,
        double roomRentPerDay,
        int stayDays,
        String procedureName
) {}
```

```java
// SimulationResponseDto.java
package com.clauseguard.dto;

public record SimulationResponseDto(
        double totalBillAmount,
        double eligibleBillAmount,
        double insurerPayout,
        double outOfPocketShock,
        double deductionPercentage,
        String breakdownExplanation
) {}
```

```java
// CompareRequestDto.java
package com.clauseguard.dto;

import java.util.UUID;

public record CompareRequestDto(
        UUID docIdA,
        UUID docIdB,
        String userProfile // e.g., "Family with 60+ parents" or "Single working professional"
) {}
```

```java
// VaultActivateRequestDto.java
package com.clauseguard.dto;

public record VaultActivateRequestDto(
        String ownerEmail
) {}
```

---

## Step 8: Core Backend Services (`service/`)

### 8.1 `PdfExtractionService.java` (Page-Tagged Text Extraction)
Extracts text page-by-page wrapped in `[PAGE N]` markers so Gemini returns accurate page numbers alongside verbatim quotes for the frontend PDF viewer.

```java
package com.clauseguard.service;

import org.apache.pdfbox.Loader;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.text.PDFTextStripper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.File;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.UUID;

@Service
public class PdfExtractionService {

    @Value("${app.storage.upload-dir}")
    private String uploadDir;

    public String saveFile(MultipartFile file) throws IOException {
        Path dirPath = Paths.get(uploadDir);
        if (!Files.exists(dirPath)) {
            Files.createDirectories(dirPath);
        }
        String storedFileName = UUID.randomUUID() + "_" + file.getOriginalFilename();
        Path filePath = dirPath.resolve(storedFileName);
        Files.copy(file.getInputStream(), filePath);
        return filePath.toString();
    }

    public String extractPageTaggedText(String filePath) throws IOException {
        StringBuilder taggedContent = new StringBuilder();
        try (PDDocument document = Loader.loadPDF(new File(filePath))) {
            PDFTextStripper stripper = new PDFTextStripper();
            int totalPages = document.getNumberOfPages();
            for (int page = 1; page <= totalPages; page++) {
                stripper.setStartPage(page);
                stripper.setEndPage(page);
                String pageText = stripper.getText(document);
                taggedContent.append("\n[PAGE ").append(page).append("]\n")
                             .append(pageText.trim())
                             .append("\n");
            }
        }
        return taggedContent.toString();
    }
}
```

### 8.2 `GeminiAiService.java` (Structured JSON Contract Audit & Comparison)
Uses the official `com.google.genai:google-genai` SDK with `responseMimeType("application/json")` so every response parses cleanly into Java objects without markdown parsing errors.

```java
package com.clauseguard.service;

import com.google.genai.Client;
import com.google.genai.types.GenerateContentConfig;
import com.google.genai.types.GenerateContentResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

@Service
public class GeminiAiService {

    private final Client geminiClient;
    private final String modelName;

    public GeminiAiService(
            @Value("${app.gemini.api-key}") String apiKey,
            @Value("${app.gemini.model}") String modelName) {
        this.geminiClient = Client.builder().apiKey(apiKey).build();
        this.modelName = modelName;
    }

    public String auditContractText(String pageTaggedText, String docType) {
        String prompt = """
            You are an expert Indian consumer protection lawyer and insurance actuary.
            Analyze the following %s document text. Note that pages are marked with [PAGE X].

            Return ONLY valid raw JSON matching this exact structure (no markdown fences):
            {
              "fairnessScore": 65,
              "summary": "2-sentence plain English verdict on this document.",
              "redFlags": [
                {
                  "category": "FINANCIAL_TRAP | LOCK_IN | EXCLUSION",
                  "severity": "HIGH | MEDIUM | LOW",
                  "pageNumber": 1,
                  "exactQuote": "Verbatim 10-25 word substring copied directly from that page so UI can highlight it",
                  "plainExplanation": "Why this hurts the user in simple words",
                  "counterClause": "Fair, legally balanced replacement clause",
                  "negotiationMessage": "Polite, ready-to-send WhatsApp/email message requesting this amendment"
                }
              ],
              "simulationRules": {
                "roomRentCapPerDay": 5000,
                "proportionateDeductionApplies": true,
                "coPayPercent": 10,
                "preExistingWaitingMonths": 24,
                "earlyExitPenaltyMonths": 2,
                "securityDepositMonths": 6
              },
              "criticalDates": [
                {
                  "title": "Free-Look Cancellation Window / Move-Out Notice Deadline",
                  "offsetDaysFromToday": 15
                }
              ]
            }

            Rules:
            - Extract 4 to 7 realistic red flags.
            - Ensure `exactQuote` matches the exact spelling and casing found in the document text.
            - If a numeric parameter (like roomRentCapPerDay) is not present (e.g., no cap), set roomRentCapPerDay to 0 and proportionateDeductionApplies to false.

            DOCUMENT TEXT:
            %s
            """.formatted(docType, pageTaggedText);

        GenerateContentConfig config = GenerateContentConfig.builder()
                .responseMimeType("application/json")
                .temperature(0.2f)
                .build();

        GenerateContentResponse response = geminiClient.models.generateContent(modelName, prompt, config);
        return response.text();
    }

    public String comparePolicies(String rulesJsonA, String nameA, String rulesJsonB, String nameB, String userProfile) {
        String prompt = """
            Compare two policies/contracts for a user with profile: "%s".
            Policy A (%s): %s
            Policy B (%s): %s

            Return ONLY valid raw JSON matching this exact structure:
            {
              "winnerName": "Name of better policy",
              "winnerSummary": "Clear 2-sentence explanation of why it wins for this user profile",
              "comparisonRows": [
                {
                  "criterion": "Room Rent Limit / Waiting Period / Co-Pay / Lock-in Penalty",
                  "policyAValue": "Value in A",
                  "policyBValue": "Value in B",
                  "winner": "A | B | TIE",
                  "impactNote": "Short plain-English note"
                }
              ]
            }
            """.formatted(userProfile, nameA, rulesJsonA, nameB, rulesJsonB);

        GenerateContentConfig config = GenerateContentConfig.builder()
                .responseMimeType("application/json")
                .temperature(0.2f)
                .build();

        return geminiClient.models.generateContent(modelName, prompt, config).text();
    }
}
```

### 8.3 `DocumentAuditService.java` (Orchestrates Upload + AI + DB Persistence)

```java
package com.clauseguard.service;

import com.clauseguard.model.PolicyDocument;
import com.clauseguard.model.RedFlagClause;
import com.clauseguard.model.VaultDeadline;
import com.clauseguard.repository.PolicyDocumentRepository;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class DocumentAuditService {

    private final PdfExtractionService pdfExtractionService;
    private final GeminiAiService geminiAiService;
    private final PolicyDocumentRepository documentRepository;
    private final ObjectMapper objectMapper;

    public PolicyDocument processAndAuditDocument(MultipartFile file, String docType) throws Exception {
        // 1. Save PDF file & extract page-tagged text
        String savedPath = pdfExtractionService.saveFile(file);
        String pageTaggedText = pdfExtractionService.extractPageTaggedText(savedPath);

        // 2. Run Gemini AI structured audit
        String auditJsonRaw = geminiAiService.auditContractText(pageTaggedText, docType);
        JsonNode root = objectMapper.readTree(auditJsonRaw);

        // 3. Build PolicyDocument entity
        PolicyDocument doc = PolicyDocument.builder()
                .fileName(file.getOriginalFilename())
                .docType(docType)
                .storagePath(savedPath)
                .fairnessScore(root.path("fairnessScore").asInt(50))
                .summary(root.path("summary").asText())
                .simulationRulesJson(root.path("simulationRules").toString())
                .savedInVault(false)
                .uploadedAt(LocalDateTime.now())
                .build();

        // 4. Parse RedFlagClauses
        JsonNode flagsNode = root.path("redFlags");
        if (flagsNode.isArray()) {
            for (JsonNode f : flagsNode) {
                RedFlagClause clause = RedFlagClause.builder()
                        .category(f.path("category").asText("FINANCIAL_TRAP"))
                        .severity(f.path("severity").asText("HIGH"))
                        .pageNumber(f.path("pageNumber").asInt(1))
                        .exactQuote(f.path("exactQuote").asText())
                        .plainExplanation(f.path("plainExplanation").asText())
                        .counterClause(f.path("counterClause").asText())
                        .negotiationMessage(f.path("negotiationMessage").asText())
                        .document(doc)
                        .build();
                doc.getRedFlags().add(clause);
            }
        }

        // 5. Parse Critical Deadlines
        JsonNode datesNode = root.path("criticalDates");
        if (datesNode.isArray()) {
            for (JsonNode d : datesNode) {
                int offsetDays = d.path("offsetDaysFromToday").asInt(15);
                VaultDeadline deadline = VaultDeadline.builder()
                        .title(d.path("title").asText("Policy Review Deadline"))
                        .deadlineDate(LocalDate.now().plusDays(offsetDays))
                        .alertSent(false)
                        .document(doc)
                        .build();
                doc.getDeadlines().add(deadline);
            }
        }

        return documentRepository.save(doc);
    }

    public PolicyDocument getDocument(UUID id) {
        return documentRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Document not found: " + id));
    }
}
```

### 8.4 `FinancialSimulatorService.java` ("What-If" Out-of-Pocket Math Engine)
Performs deterministic arithmetic on the extracted policy rules—including **Proportionate Room-Rent Deduction** math.

```java
package com.clauseguard.service;

import com.clauseguard.dto.SimulationRequestDto;
import com.clauseguard.dto.SimulationResponseDto;
import com.clauseguard.model.PolicyDocument;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.UUID;

@Service
@RequiredArgsConstructor
public class FinancialSimulatorService {

    private final DocumentAuditService auditService;
    private final ObjectMapper objectMapper;

    public SimulationResponseDto simulateClaim(UUID docId, SimulationRequestDto req) throws Exception {
        PolicyDocument doc = auditService.getDocument(docId);
        JsonNode rules = objectMapper.readTree(doc.getSimulationRulesJson());

        double roomCap = rules.path("roomRentCapPerDay").asDouble(0);
        boolean proportionateApplies = rules.path("proportionateDeductionApplies").asBoolean(false);
        double coPayPercent = rules.path("coPayPercent").asDouble(0);

        double totalBill = req.totalBillAmount();
        double eligibleBill = totalBill;
        StringBuilder explanation = new StringBuilder();

        // Check Room-Rent Proportionate Deduction Trap
        if (roomCap > 0 && req.roomRentPerDay() > roomCap) {
            if (proportionateApplies) {
                double ratio = roomCap / req.roomRentPerDay();
                eligibleBill = totalBill * ratio;
                double cutPct = (1.0 - ratio) * 100.0;
                explanation.append(String.format(
                    "Room Rent Trap Triggered! Your chosen room (₹%.0f/day) exceeds the ₹%.0f/day cap. " +
                    "Because proportionate deduction applies, your entire hospital bill was slashed by %.1f%%. ",
                    req.roomRentPerDay(), roomCap, cutPct
                ));
            } else {
                double excessRoomCost = (req.roomRentPerDay() - roomCap) * req.stayDays();
                eligibleBill = Math.max(0, totalBill - excessRoomCost);
                explanation.append(String.format(
                    "Excess room rent of ₹%.0f deducted for %d days. ", excessRoomCost, req.stayDays()
                ));
            }
        } else {
            explanation.append("Your selected room is within policy limits (no room-rent penalty). ");
        }

        // Apply Mandatory Co-Pay %
        double coPayDeduction = eligibleBill * (coPayPercent / 100.0);
        double insurerPayout = Math.max(0, eligibleBill - coPayDeduction);
        double outOfPocketShock = totalBill - insurerPayout;
        double totalDeductionPct = (totalBill > 0) ? (outOfPocketShock / totalBill) * 100.0 : 0;

        if (coPayPercent > 0) {
            explanation.append(String.format("A mandatory %.0f%% co-pay deducted an additional ₹%.0f.",
                    coPayPercent, coPayDeduction));
        }

        return new SimulationResponseDto(
                Math.round(totalBill),
                Math.round(eligibleBill),
                Math.round(insurerPayout),
                Math.round(outOfPocketShock),
                Math.round(totalDeductionPct * 10.0) / 10.0,
                explanation.toString().trim()
        );
    }
}
```

### 8.5 `PolicyComparatorService.java` (Side-by-Side Comparison)

```java
package com.clauseguard.service;

import com.clauseguard.dto.CompareRequestDto;
import com.clauseguard.model.PolicyDocument;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class PolicyComparatorService {

    private final DocumentAuditService auditService;
    private final GeminiAiService geminiAiService;

    public String compareDocuments(CompareRequestDto req) {
        PolicyDocument docA = auditService.getDocument(req.docIdA());
        PolicyDocument docB = auditService.getDocument(req.docIdB());

        return geminiAiService.comparePolicies(
                docA.getSimulationRulesJson(), docA.getFileName(),
                docB.getSimulationRulesJson(), docB.getFileName(),
                req.userProfile()
        );
    }
}
```

### 8.6 `DeadlineWatchdogService.java` (Scheduled Cron + Live Demo Trigger)

```java
package com.clauseguard.service;

import com.clauseguard.model.PolicyDocument;
import com.clauseguard.model.VaultDeadline;
import com.clauseguard.repository.PolicyDocumentRepository;
import com.clauseguard.repository.VaultDeadlineRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Slf4j
public class DeadlineWatchdogService {

    private final PolicyDocumentRepository documentRepository;
    private final VaultDeadlineRepository deadlineRepository;
    private final JavaMailSender mailSender;

    public PolicyDocument saveToVault(UUID docId, String ownerEmail) {
        PolicyDocument doc = documentRepository.findById(docId)
                .orElseThrow(() -> new RuntimeException("Document not found"));
        doc.setSavedInVault(true);
        doc.setOwnerEmail(ownerEmail);
        return documentRepository.save(doc);
    }

    public List<PolicyDocument> getVaultDocuments() {
        return documentRepository.findBySavedInVaultTrue();
    }

    // Runs automatically every day at 9:00 AM
    @Scheduled(cron = "0 0 9 * * *")
    public void runScheduledWatchdog() {
        triggerUpcomingAlerts(false);
    }

    // Can also be invoked live during the hackathon presentation
    public int triggerUpcomingAlerts(boolean forceDemoMode) {
        LocalDate threshold = forceDemoMode ? LocalDate.now().plusYears(5) : LocalDate.now().plusDays(15);
        List<VaultDeadline> dueDeadlines = deadlineRepository
                .findByAlertSentFalseAndDeadlineDateLessThanEqual(threshold);

        int sentCount = 0;
        for (VaultDeadline deadline : dueDeadlines) {
            PolicyDocument doc = deadline.getDocument();
            if (doc != null && doc.isSavedInVault() && doc.getOwnerEmail() != null) {
                sendAlertEmail(doc.getOwnerEmail(), doc.getFileName(), deadline);
                deadline.setAlertSent(true);
                deadlineRepository.save(deadline);
                sentCount++;
            }
        }
        return sentCount;
    }

    private void sendAlertEmail(String to, String docName, VaultDeadline deadline) {
        try {
            SimpleMailMessage message = new SimpleMailMessage();
            message.setTo(to);
            message.setSubject("⚠️ ClauseGuard Watchdog Alert: " + deadline.getTitle());
            message.setText(String.format(
                "Hello,\n\nYour saved contract '%s' has an upcoming critical deadline:\n\n" +
                "• Action Required: %s\n" +
                "• Deadline Date: %s\n\n" +
                "Take action before this window closes to avoid auto-renewal or penalty charges.\n\n" +
                "— ClauseGuard AI Watchdog",
                docName, deadline.getTitle(), deadline.getDeadlineDate()
            ));
            mailSender.send(message);
            log.info("Watchdog alert email sent to {}", to);
        } catch (Exception e) {
            log.error("Failed to send watchdog email: {}", e.getMessage());
        }
    }
}
```

---

## Step 9: REST Controllers (`controller/`)

### 9.1 `DocumentController.java`

```java
package com.clauseguard.controller;

import com.clauseguard.dto.CompareRequestDto;
import com.clauseguard.dto.SimulationRequestDto;
import com.clauseguard.dto.SimulationResponseDto;
import com.clauseguard.model.PolicyDocument;
import com.clauseguard.repository.PolicyDocumentRepository;
import com.clauseguard.service.DocumentAuditService;
import com.clauseguard.service.FinancialSimulatorService;
import com.clauseguard.service.PolicyComparatorService;
import lombok.RequiredArgsConstructor;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.File;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/documents")
@RequiredArgsConstructor
public class DocumentController {

    private final DocumentAuditService auditService;
    private final FinancialSimulatorService simulatorService;
    private final PolicyComparatorService comparatorService;
    private final PolicyDocumentRepository documentRepository;

    // 1. Upload & Audit PDF
    @PostMapping(value = "/upload", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<PolicyDocument> uploadDocument(
            @RequestParam("file") MultipartFile file,
            @RequestParam(value = "docType", defaultValue = "INSURANCE") String docType) throws Exception {
        return ResponseEntity.ok(auditService.processAndAuditDocument(file, docType));
    }

    // 2. List all uploaded documents (for sample picker & comparator dropdowns)
    @GetMapping
    public ResponseEntity<List<PolicyDocument>> listDocuments() {
        return ResponseEntity.ok(documentRepository.findAll());
    }

    // 3. Get single audited document with red flags
    @GetMapping("/{id}")
    public ResponseEntity<PolicyDocument> getDocument(@PathVariable UUID id) {
        return ResponseEntity.ok(auditService.getDocument(id));
    }

    // 4. Stream raw PDF bytes to frontend Split-Screen PDF Viewer
    @GetMapping("/{id}/file")
    public ResponseEntity<Resource> getPdfFile(@PathVariable UUID id) {
        PolicyDocument doc = auditService.getDocument(id);
        File file = new File(doc.getStoragePath());
        Resource resource = new FileSystemResource(file);

        return ResponseEntity.ok()
                .contentType(MediaType.APPLICATION_PDF)
                .header(HttpHeaders.CONTENT_DISPOSITION, "inline; filename=\"" + doc.getFileName() + "\"")
                .body(resource);
    }

    // 5. "What-If" Financial Bill Simulator
    @PostMapping("/{id}/simulate")
    public ResponseEntity<SimulationResponseDto> simulateBill(
            @PathVariable UUID id,
            @RequestBody SimulationRequestDto request) throws Exception {
        return ResponseEntity.ok(simulatorService.simulateClaim(id, request));
    }

    // 6. Side-by-Side Multi-Policy Comparator
    @PostMapping(value = "/compare", produces = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<String> comparePolicies(@RequestBody CompareRequestDto request) {
        return ResponseEntity.ok(comparatorService.compareDocuments(request));
    }
}
```

### 9.2 `VaultController.java`

```java
package com.clauseguard.controller;

import com.clauseguard.dto.VaultActivateRequestDto;
import com.clauseguard.model.PolicyDocument;
import com.clauseguard.service.DeadlineWatchdogService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/vault")
@RequiredArgsConstructor
public class VaultController {

    private final DeadlineWatchdogService watchdogService;

    @GetMapping
    public ResponseEntity<List<PolicyDocument>> getVaultDocuments() {
        return ResponseEntity.ok(watchdogService.getVaultDocuments());
    }

    @PostMapping("/{docId}/activate")
    public ResponseEntity<PolicyDocument> activateVault(
            @PathVariable UUID docId,
            @RequestBody VaultActivateRequestDto request) {
        return ResponseEntity.ok(watchdogService.saveToVault(docId, request.ownerEmail()));
    }

    // Live Demo Endpoint: Immediately triggers email alerts for testing on stage
    @PostMapping("/trigger-now")
    public ResponseEntity<Map<String, Object>> triggerWatchdogNow() {
        int emailsSent = watchdogService.triggerUpcomingAlerts(true);
        return ResponseEntity.ok(Map.of(
                "status", "SUCCESS",
                "emailsTriggered", emailsSent
        ));
    }
}
```

---

## Step 10: Quick API Verification Checklist (Before Frontend Integration)

Run `./mvnw spring-boot:run` with `GEMINI_API_KEY` set and verify these 5 endpoints using Postman or `curl`:

1. **Upload & Audit:** `POST /api/documents/upload` (form-data: `file=@sample_insurance.pdf`, `docType=INSURANCE`) → Verify `fairnessScore`, `redFlags[]` with `pageNumber` & `exactQuote`, and `simulationRulesJson` are stored in Cloud PostgreSQL.
2. **Stream PDF:** `GET /api/documents/{id}/file` → Verify raw PDF opens in browser.
3. **Bill Simulator:** `POST /api/documents/{id}/simulate` with `{"totalBillAmount": 250000, "roomRentPerDay": 8000, "stayDays": 5, "procedureName": "Knee Surgery"}` → Verify `outOfPocketShock` reflects proportionate room-rent deduction.
4. **Compare Policies:** `POST /api/documents/compare` with `{"docIdA": "...", "docIdB": "...", "userProfile": "Parents 60+"}` → Verify normalized comparison JSON returns.
5. **Vault & Watchdog:** `POST /api/vault/{id}/activate` with `{"ownerEmail": "you@example.com"}` followed by `POST /api/vault/trigger-now` → Verify alert email arrives in Mailtrap/Inbox.