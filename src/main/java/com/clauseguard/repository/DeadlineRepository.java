package com.clauseguard.repository;

import com.clauseguard.model.DeadlineEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface DeadlineRepository extends JpaRepository<DeadlineEntity, String> {
    List<DeadlineEntity> findAllByOrderByDueDateAsc();
    List<DeadlineEntity> findTop5ByStatusOrderByDueDateAsc(String status);
    long countByStatus(String status);
    void deleteByDocumentId(String documentId);
}
