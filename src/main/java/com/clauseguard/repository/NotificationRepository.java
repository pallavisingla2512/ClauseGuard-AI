package com.clauseguard.repository;

import com.clauseguard.model.NotificationEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface NotificationRepository extends JpaRepository<NotificationEntity, String> {
    List<NotificationEntity> findAllByOrderByCreatedAtDesc();
    List<NotificationEntity> findTop10ByOrderByCreatedAtDesc();
}
