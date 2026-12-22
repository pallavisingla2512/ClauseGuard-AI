package com.clauseguard.service;

import com.clauseguard.model.ClauseEntity;
import com.clauseguard.model.DocumentEntity;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.pdmodel.PDPage;
import org.apache.pdfbox.pdmodel.PDPageContentStream;
import org.apache.pdfbox.pdmodel.common.PDRectangle;
import org.apache.pdfbox.pdmodel.font.PDType1Font;
import org.apache.pdfbox.pdmodel.font.Standard14Fonts;
import org.springframework.stereotype.Service;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.util.ArrayList;
import java.util.List;

@Service
public class PdfReportService {

    public byte[] generateAuditReport(DocumentEntity doc, List<ClauseEntity> clauses) throws IOException {
        try (PDDocument pdf = new PDDocument(); ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            PDType1Font fontBold = new PDType1Font(Standard14Fonts.FontName.HELVETICA_BOLD);
            PDType1Font fontRegular = new PDType1Font(Standard14Fonts.FontName.HELVETICA);

            PageCursor cursor = new PageCursor(pdf);
            cursor.writeLine("ClauseGuard AI - Audit Report", fontBold, 18, 26);
            cursor.writeLine("Document: " + sanitize(doc.getTitle()), fontBold, 12, 18);
            cursor.writeLine("Category: " + sanitize(doc.getDomainCategory() != null ? doc.getDomainCategory() : "GENERAL")
                    + "   |   Type: " + sanitize(doc.getDocumentType()), fontRegular, 10, 16);
            cursor.writeLine("Fairness / Value Score: " + doc.getFairnessScore() + "/100"
                    + "   |   Estimated Exposure: Rs. " + Math.round(doc.getEstimatedExposure()), fontBold, 11, 20);

            if (doc.getSummary() != null && !doc.getSummary().isBlank()) {
                cursor.writeLine("Executive Summary", fontBold, 12, 16);
                cursor.writeWrapped(sanitize(doc.getSummary()), fontRegular, 10, 14);
                cursor.advance(8);
            }

            cursor.writeLine("Analyzed Findings & Clauses (" + clauses.size() + ")", fontBold, 13, 18);
            if (clauses.isEmpty()) {
                cursor.writeLine("No individual clauses recorded for this document.", fontRegular, 10, 14);
            } else {
                int idx = 1;
                for (ClauseEntity c : clauses) {
                    cursor.ensureSpace(70);
                    cursor.writeLine(idx++ + ". " + sanitize(c.getSectionTitle())
                            + " [" + sanitize(c.getSeverity()).toUpperCase() + "]", fontBold, 11, 15);
                    cursor.writeWrapped("Finding: " + sanitize(c.getPlainExplanation()), fontRegular, 10, 14);
                    if (c.getFinancialImplication() != null && !c.getFinancialImplication().isBlank()) {
                        cursor.writeWrapped("Impact: " + sanitize(c.getFinancialImplication()), fontRegular, 9, 13);
                    }
                    if (c.getRecommendedAction() != null && !c.getRecommendedAction().isBlank()) {
                        cursor.writeWrapped("Action: " + sanitize(c.getRecommendedAction()), fontRegular, 9, 13);
                    }
                    cursor.advance(8);
                }
            }

            cursor.close();
            pdf.save(out);
            return out.toByteArray();
        }
    }

    private String sanitize(String input) {
        if (input == null) return "";
        return input
                .replace("₹", "Rs. ")
                .replace("•", "-")
                .replace("—", "-")
                .replace("–", "-")
                .replaceAll("[^\\x20-\\x7E]", " ")
                .replaceAll("\\s+", " ")
                .trim();
    }

    private static class PageCursor {
        private final PDDocument pdf;
        private PDPageContentStream stream;
        private float y;
        private static final float MARGIN = 50;
        private static final float TOP_Y = 745;
        private static final float BOTTOM_Y = 55;
        private static final float MAX_WIDTH = 495;

        PageCursor(PDDocument pdf) throws IOException {
            this.pdf = pdf;
            newPage();
        }

        private void newPage() throws IOException {
            if (stream != null) {
                stream.close();
            }
            PDPage page = new PDPage(PDRectangle.A4);
            pdf.addPage(page);
            stream = new PDPageContentStream(pdf, page);
            y = TOP_Y;
        }

        void ensureSpace(float needed) throws IOException {
            if (y - needed < BOTTOM_Y) {
                newPage();
            }
        }

        void advance(float pts) throws IOException {
            y -= pts;
            if (y < BOTTOM_Y) {
                newPage();
            }
        }

        void writeLine(String text, PDType1Font font, float size, float lineHeight) throws IOException {
            ensureSpace(lineHeight);
            stream.beginText();
            stream.setFont(font, size);
            stream.newLineAtOffset(MARGIN, y);
            stream.showText(text);
            stream.endText();
            y -= lineHeight;
        }

        void writeWrapped(String text, PDType1Font font, float size, float lineHeight) throws IOException {
            for (String line : wrap(text, font, size)) {
                writeLine(line, font, size, lineHeight);
            }
        }

        private List<String> wrap(String text, PDType1Font font, float size) throws IOException {
            List<String> lines = new ArrayList<>();
            String[] words = text.split(" ");
            StringBuilder current = new StringBuilder();
            for (String w : words) {
                String candidate = current.length() == 0 ? w : current + " " + w;
                float width = font.getStringWidth(candidate) / 1000f * size;
                if (width > MAX_WIDTH && current.length() > 0) {
                    lines.add(current.toString());
                    current = new StringBuilder(w);
                } else {
                    current = new StringBuilder(candidate);
                }
            }
            if (current.length() > 0) {
                lines.add(current.toString());
            }
            return lines;
        }

        void close() throws IOException {
            if (stream != null) {
                stream.close();
            }
        }
    }
}
