package com.edo.controller;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import com.edo.dto.DocumentResponse;
import com.edo.dto.ReviewRequest;
import com.edo.model.Document;
import com.edo.service.DocumentService;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.List;

@RestController
@RequestMapping("/api/documents")
@RequiredArgsConstructor
public class DocumentController {

    private final DocumentService documentService;

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<DocumentResponse> create(
            @RequestParam String title,
            @RequestParam(required = false) String description,
            @RequestParam Integer recipientCode,
            @RequestPart(required = false) MultipartFile file,
            Authentication authentication) throws IOException {
        return ResponseEntity.ok(documentService.createDocument(title, description, recipientCode, file,
                authentication.getName()));
    }

    @PutMapping(value = "/{id}", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<DocumentResponse> update(
            @PathVariable Long id,
            @RequestParam String title,
            @RequestParam(required = false) String description,
            @RequestPart(required = false) MultipartFile file,
            Authentication authentication) throws IOException {
        return ResponseEntity.ok(documentService.updateDocument(id, title, description, file,
                authentication.getName()));
    }

    @PatchMapping("/{id}/review")
    public ResponseEntity<DocumentResponse> review(
            @PathVariable Long id,
            @Valid @RequestBody ReviewRequest request,
            Authentication authentication) {
        return ResponseEntity.ok(documentService.reviewDocument(id, request, authentication.getName()));
    }

    @GetMapping("/outgoing")
    public ResponseEntity<List<DocumentResponse>> outgoing(Authentication authentication) {
        return ResponseEntity.ok(documentService.getMyDocuments(authentication.getName()));
    }

    @GetMapping("/incoming")
    public ResponseEntity<List<DocumentResponse>> incoming(Authentication authentication) {
        return ResponseEntity.ok(documentService.getIncomingDocuments(authentication.getName()));
    }

    @GetMapping("/{id}")
    public ResponseEntity<DocumentResponse> getById(
            @PathVariable Long id,
            Authentication authentication) {
        return ResponseEntity.ok(documentService.getDocument(id, authentication.getName()));
    }

    @GetMapping("/{id}/download")
    public ResponseEntity<byte[]> download(
            @PathVariable Long id,
            Authentication authentication) throws IOException {
        Document doc = documentService.getDocumentForDownload(id, authentication.getName());
        if (doc.getFilePath() == null) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "У документа нет файла");
        }
        Path path = Paths.get(doc.getFilePath());
        if (!Files.exists(path)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Файл не найден");
        }

        byte[] content = Files.readAllBytes(path);
        String fileName = doc.getFileName() == null ? "document" : doc.getFileName();
        MediaType mediaType = MediaType.APPLICATION_OCTET_STREAM;
        if (doc.getContentType() != null && !doc.getContentType().isBlank()) {
            try {
                mediaType = MediaType.parseMediaType(doc.getContentType());
            } catch (IllegalArgumentException ignored) {
                // отдаём как есть
            }
        }
        ContentDisposition disposition = ContentDisposition.attachment()
                .filename(fileName, StandardCharsets.UTF_8)
                .build();
        return ResponseEntity.ok()
                .contentType(mediaType)
                .header(HttpHeaders.CONTENT_DISPOSITION, disposition.toString())
                .body(content);
    }
}
