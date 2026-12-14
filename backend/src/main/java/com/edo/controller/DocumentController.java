package com.edo.controller;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import com.edo.dto.DocumentResponse;
import com.edo.dto.ReviewRequest;
import com.edo.service.DocumentService;

import java.io.IOException;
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
}
