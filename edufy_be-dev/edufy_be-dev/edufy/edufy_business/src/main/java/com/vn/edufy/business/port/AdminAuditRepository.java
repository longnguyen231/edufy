package com.vn.edufy.business.port;

import java.time.Instant;

public interface AdminAuditRepository {
    void save(String entityType,
              String entityId,
              String action,
              String beforeData,
              String afterData,
              String adminId,
              Instant createdAt);
}
