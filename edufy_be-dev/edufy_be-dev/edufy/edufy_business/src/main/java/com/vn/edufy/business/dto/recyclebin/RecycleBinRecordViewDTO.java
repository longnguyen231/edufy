package com.vn.edufy.business.dto.recyclebin;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class RecycleBinRecordViewDTO {
    private String id;
    private String entityId;
    private String entityType;
    private String displayName;
    private String tenantId;
    private String deletedBy;
    private Instant deletedAt;
    private String module;
    private String reason;
    private String snapshot;
    private String dependencies;
    private Instant purgedAt;
    private String restoreState;
    private String restoreError;
}
