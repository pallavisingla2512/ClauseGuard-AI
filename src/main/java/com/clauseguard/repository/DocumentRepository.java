package com.clauseguard.repository;

import com.clauseguard.model.DocumentEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface DocumentRepository extends JpaRepository<DocumentEntity, String> {
    List<DocumentEntity> findAllByOrderByCreatedAtDesc();
    List<DocumentEntity> findTop5ByOrderByCreatedAtDesc();
    long countByIsDemo(int isDemo);
}
