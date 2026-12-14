package com.edo.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.edo.model.Document;

public interface DocumentRepository extends JpaRepository<Document, Long> {
    List<Document> findAllBySenderIdOrderByCreatedAtDesc(Long senderId);

    List<Document> findAllByRecipientIdOrderByCreatedAtDesc(Long recipientId);
}
