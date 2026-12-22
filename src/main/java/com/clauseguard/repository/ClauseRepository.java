package com.clauseguard.repository;

import com.clauseguard.model.ClauseEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ClauseRepository extends JpaRepository<ClauseEntity, String> {
    List<ClauseEntity> findByDocumentId(String documentId);
    void deleteByDocumentId(String documentId);
}
