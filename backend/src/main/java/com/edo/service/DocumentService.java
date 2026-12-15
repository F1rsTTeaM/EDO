package com.edo.service;

import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import com.edo.dto.DocumentResponse;
import com.edo.dto.ReviewRequest;
import com.edo.model.Document;
import com.edo.model.DocumentStatus;
import com.edo.model.ReviewAction;
import com.edo.model.User;
import com.edo.repository.DocumentRepository;
import com.edo.repository.UserRepository;

import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class DocumentService {

    private final DocumentRepository documentRepository;
    private final UserRepository userRepository;

    @Value("${app.upload-dir:uploads}")
    private String uploadDir;

    @Transactional
    public DocumentResponse createDocument(String title, String description, Integer recipientCode,
            MultipartFile file, String username) throws IOException {
        User sender = findUser(username);
        User recipient = userRepository.findByUserCode(recipientCode)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
                        "Получатель с кодом " + recipientCode + " не найден"));

        if (recipient.getId().equals(sender.getId())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Нельзя отправить документ самому себе");
        }

        Document doc = new Document();
        doc.setTitle(title);
        doc.setDescription(description);
        doc.setSender(sender);
        doc.setRecipient(recipient);
        doc.setStatus(DocumentStatus.PENDING);

        saveFile(doc, file);
        return toResponse(documentRepository.save(doc));
    }

    @Transactional
    public DocumentResponse updateDocument(Long id, String title, String description,
            MultipartFile file, String username) throws IOException {
        Document doc = findById(id);
        User sender = findUser(username);
        if (!doc.getSender().getId().equals(sender.getId())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                    "Только отправитель может редактировать документ");
        }
        if (doc.getStatus() != DocumentStatus.DRAFT && doc.getStatus() != DocumentStatus.REVISION) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Редактировать можно только черновик или документ на доработке");
        }

        doc.setTitle(title);
        doc.setDescription(description);
        if (file != null && !file.isEmpty()) {
            saveFile(doc, file);
        }
        doc.setStatus(DocumentStatus.PENDING);
        doc.setReviewComment(null);
        return toResponse(documentRepository.save(doc));
    }

    @Transactional
    public DocumentResponse reviewDocument(Long id, ReviewRequest request, String username) {
        Document doc = findById(id);
        User recipient = findUser(username);
        if (!doc.getRecipient().getId().equals(recipient.getId())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                    "Только получатель может вынести решение по документу");
        }
        if (doc.getStatus() != DocumentStatus.PENDING) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Документ не ожидает согласования");
        }

        if ((request.getAction() == ReviewAction.REJECT || request.getAction() == ReviewAction.REQUEST_REVISION)
                && (request.getComment() == null || request.getComment().isBlank())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Для возврата на доработку или отклонения нужен комментарий");
        }

        DocumentStatus status = switch (request.getAction()) {
            case APPROVE -> DocumentStatus.APPROVED;
            case REJECT -> DocumentStatus.REJECTED;
            case REQUEST_REVISION -> DocumentStatus.REVISION;
        };
        doc.setStatus(status);
        doc.setReviewComment(request.getComment());
        return toResponse(documentRepository.save(doc));
    }

    @Transactional(readOnly = true)
    public List<DocumentResponse> getMyDocuments(String username) {
        User user = findUser(username);
        return documentRepository.findAllBySenderIdOrderByCreatedAtDesc(user.getId())
                .stream().map(this::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public List<DocumentResponse> getIncomingDocuments(String username) {
        User user = findUser(username);
        return documentRepository.findAllByRecipientIdOrderByCreatedAtDesc(user.getId())
                .stream().map(this::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public DocumentResponse getDocument(Long id, String username) {
        Document doc = findById(id);
        checkAccess(doc, username);
        return toResponse(doc);
    }

    @Transactional(readOnly = true)
    public Document getDocumentForDownload(Long id, String username) {
        Document doc = findById(id);
        checkAccess(doc, username);
        return doc;
    }

    public Document findById(Long id) {
        return documentRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Документ не найден"));
    }

    private void checkAccess(Document doc, String username) {
        User user = findUser(username);
        boolean isSender = doc.getSender().getId().equals(user.getId());
        boolean isRecipient = doc.getRecipient().getId().equals(user.getId());
        if (!isSender && !isRecipient) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Нет доступа к документу");
        }
    }

    private User findUser(String username) {
        return userRepository.findByUsername(username)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Пользователь не найден"));
    }

    private void saveFile(Document doc, MultipartFile file) throws IOException {
        if (file == null || file.isEmpty())
            return;

        Path dir = Paths.get(uploadDir);
        Files.createDirectories(dir);

        String storedName = UUID.randomUUID().toString();
        Path target = dir.resolve(storedName);
        try (InputStream in = file.getInputStream()) {
            Files.copy(in, target);
        }

        doc.setFileName(file.getOriginalFilename());
        doc.setStoredFileName(storedName);
        doc.setFilePath(target.toString());
        doc.setFileSize(file.getSize());
        doc.setContentType(file.getContentType());
    }

    private DocumentResponse toResponse(Document doc) {
        return DocumentResponse.builder()
                .id(doc.getId())
                .title(doc.getTitle())
                .description(doc.getDescription())
                .status(doc.getStatus().name())
                .senderId(doc.getSender().getId())
                .senderUsername(doc.getSender().getUsername())
                .recipientId(doc.getRecipient().getId())
                .recipientUsername(doc.getRecipient().getUsername())
                .fileName(doc.getFileName())
                .fileSize(doc.getFileSize())
                .reviewComment(doc.getReviewComment())
                .createdAt(doc.getCreatedAt())
                .updatedAt(doc.getUpdatedAt())
                .build();
    }
}
