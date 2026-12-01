package com.csit321g1.lukydizy.memoria.guest;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.LinkedHashMap;
import java.util.Locale;
import java.util.Map;

import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MaxUploadSizeExceededException;
import org.springframework.web.multipart.MultipartFile;

import com.csit321g1.lukydizy.memoria.notes.NoteFileExtractor;
import com.csit321g1.lukydizy.memoria.shared.error.InvalidRequestException;

import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

/**
 * Stateless, account-free endpoints for Guest Mode.
 * Never reads or writes account-owned database tables.
 */
@RestController
@RequestMapping("/api/guest")
public class GuestController {

    private final NoteFileExtractor extractor;
    private final ObjectMapper mapper;

    public GuestController(NoteFileExtractor extractor, ObjectMapper mapper) {
        this.extractor = extractor;
        this.mapper = mapper;
    }

    /**
     * POST /api/guest/extract: extracts plain text from an uploaded file without saving it to any account.
     * Supports .md, .txt, .pdf, .docx, .pptx, and Memoria note/reviewer .json exports.
     */
    @PostMapping(value = "/extract", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public Map<String, Object> extract(@RequestParam("file") MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new InvalidRequestException("Please choose a non-empty file to extract.");
        }
        if (file.getSize() > NoteFileExtractor.MAX_FILE_BYTES) {
            throw new MaxUploadSizeExceededException(NoteFileExtractor.MAX_FILE_BYTES);
        }

        String originalName = file.getOriginalFilename() == null ? "" : file.getOriginalFilename().trim();
        if (originalName.toLowerCase(Locale.ROOT).endsWith(".json")) {
            return extractMemoriaJson(file);
        }

        NoteFileExtractor.ExtractedNote extracted = extractor.extract(file, null);
        Map<String, Object> response = new LinkedHashMap<>();
        response.put("title", extracted.title());
        response.put("text", extracted.content());
        try {
            Map<String, Object> preview = extractor.preview(file);
            if (Boolean.TRUE.equals(preview.get("hasImageIssue"))) {
                response.put(
                    "notice",
                    "This document contains visual content. Extracted text may omit images and diagrams; compare it with your original file."
                );
            }
        } catch (RuntimeException ignored) {
            // Text extraction already succeeded; preview inspection is best-effort for the notice only.
        }
        return response;
    }

    private Map<String, Object> extractMemoriaJson(MultipartFile file) {
        try {
            String raw = new String(file.getBytes(), StandardCharsets.UTF_8);
            JsonNode root = mapper.readTree(raw);
            if (root == null || !root.isObject() || !root.has("content") || !root.get("content").isTextual()) {
                throw new InvalidRequestException("Choose a Memoria note or reviewer JSON export.");
            }
            String content = root.get("content").asText().trim();
            if (content.isEmpty()) {
                throw new InvalidRequestException("The JSON export does not contain any text content.");
            }
            String title = root.has("title") && root.get("title").isTextual() && !root.get("title").asText().isBlank()
                ? root.get("title").asText().trim()
                : "Imported note";
            if (title.length() > NoteFileExtractor.MAX_TITLE_LENGTH) {
                title = title.substring(0, NoteFileExtractor.MAX_TITLE_LENGTH);
            }
            Map<String, Object> response = new LinkedHashMap<>();
            response.put("title", title);
            response.put("text", content);
            return response;
        } catch (InvalidRequestException exception) {
            throw exception;
        } catch (IOException | RuntimeException exception) {
            throw new InvalidRequestException("Could not read that JSON file. Choose a valid Memoria JSON export.");
        }
    }
}
