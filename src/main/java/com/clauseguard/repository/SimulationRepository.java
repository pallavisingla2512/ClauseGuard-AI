package com.clauseguard.repository;

import com.clauseguard.model.SimulationEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface SimulationRepository extends JpaRepository<SimulationEntity, String> {
    List<SimulationEntity> findByDocumentId(String documentId);
    void deleteByDocumentId(String documentId);
}
