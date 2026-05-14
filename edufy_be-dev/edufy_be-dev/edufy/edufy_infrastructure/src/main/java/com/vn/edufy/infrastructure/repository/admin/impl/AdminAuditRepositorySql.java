package com.vn.edufy.infrastructure.repository.admin.impl;

import com.vn.edufy.business.port.AdminAuditRepository;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import org.springframework.stereotype.Repository;

import java.time.Instant;

@Repository
public class AdminAuditRepositorySql implements AdminAuditRepository {

    @PersistenceContext
    private EntityManager entityManager;

    @Override
    public void save(String entityType, String entityId, String action, String beforeData, String afterData, String adminId, Instant createdAt) {
        // Placeholder implementation; should persist audit entity.
    }
}
