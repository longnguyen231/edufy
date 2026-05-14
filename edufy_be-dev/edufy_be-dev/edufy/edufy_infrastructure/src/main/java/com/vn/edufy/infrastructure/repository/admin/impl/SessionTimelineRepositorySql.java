package com.vn.edufy.infrastructure.repository.admin.impl;

import com.vn.edufy.business.port.SessionTimelineRepository;
import com.vn.edufy.common.enums.session.Status;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import org.springframework.stereotype.Repository;

import java.time.Instant;

@Repository
public class SessionTimelineRepositorySql implements SessionTimelineRepository {

    @PersistenceContext
    private EntityManager entityManager;

    @Override
    public void saveStatusChange(String sessionId, Status fromStatus, Status toStatus, String reason, String triggeredBy, Instant createdAt) {
        // Placeholder implementation; should persist event entity.
    }
}
