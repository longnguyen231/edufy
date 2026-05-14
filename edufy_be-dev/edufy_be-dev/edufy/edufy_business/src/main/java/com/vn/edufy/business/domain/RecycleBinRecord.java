package com.vn.edufy.business.domain;

import lombok.Builder;
import lombok.Data;

import java.time.Instant;

@Data
@Builder
public class RecycleBinRecord {
    private String id;
    private String entityId;
    private String entityType;
    private String tenantId;
    private String deletedBy;
    private Instant deletedAt;
    private String module;
    private String reason;
    private String snapshot;
    private String dependencies;
    private Instant purgedAt;
    private RestoreState restoreState;
    private String restoreError;
    private Instant createdDate;
    private String createdBy;
    private Instant lastModifiedDate;
    private String lastModifiedBy;

    public enum RestoreState { PENDING, SUCCESS, FAILED }
}
