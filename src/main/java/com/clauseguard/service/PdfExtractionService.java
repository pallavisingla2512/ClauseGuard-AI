package com.clauseguard.service;

import org.apache.pdfbox.Loader;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.text.PDFTextStripper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.File;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.UUID;

@Service
public class PdfExtractionService {

    @Value("${app.storage.upload-dir:./uploads}")
    private String uploadDir;

    public String saveFile(MultipartFile file) throws IOException {
        Path dirPath = Paths.get(uploadDir);
        if (!Files.exists(dirPath)) {
            Files.createDirectories(dirPath);
        }
        String rawName = file.getOriginalFilename() != null ? file.getOriginalFilename() : "document.pdf";
        String safeName = Paths.get(rawName).getFileName().toString();
        String storedFileName = UUID.randomUUID() + "_" + safeName;
        Path filePath = dirPath.resolve(storedFileName);
        Files.copy(file.getInputStream(), filePath);
        return filePath.toString();
    }

    public String extractText(MultipartFile file, String savedPath) throws IOException {
        String name = file.getOriginalFilename() != null ? file.getOriginalFilename().toLowerCase() : "";
        String contentType = file.getContentType() != null ? file.getContentType().toLowerCase() : "";

        if (name.endsWith(".pdf") || contentType.contains("pdf")) {
            return extractPageTaggedPdfText(savedPath);
        }
        byte[] bytes = file.getBytes();
        int maxLen = Math.min(bytes.length, 50000);
        return new String(bytes, 0, maxLen, StandardCharsets.UTF_8);
    }

    public String extractPageTaggedPdfText(String filePath) throws IOException {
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
