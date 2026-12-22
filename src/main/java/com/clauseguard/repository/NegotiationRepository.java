package com.clauseguard.repository;

import com.clauseguard.model.NegotiationEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface NegotiationRepository extends JpaRepository<NegotiationEntity, String> {
    List<NegotiationEntity> findByDocumentId(String documentId);
    void deleteByDocumentId(String documentId);
}
