package com.vn.edufy.infrastructure.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Lob;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.Setter;
import org.hibernate.annotations.UuidGenerator;

import java.time.Instant;

@Getter
@Setter
@Entity
@Table(name = "recycle_bin_records")
public class RecycleBinRecordSql {

    @Id
    @UuidGenerator
    @Column(name = "id", nullable = false, updatable = false, length = 36)
    private String id;

    @Column(name = "entity_id", nullable = false, length = 64)
    private String entityId;

    @Column(name = "entity_type", nullable = false, length = 100)
    private String entityType;

    @Column(name = "tenant_id", length = 64)
    private String tenantId;

    @Column(name = "deleted_by", nullable = false, length = 64)
    private String deletedBy;

    @Column(name = "deleted_at", nullable = false)
    private Instant deletedAt;

    @Column(name = "module", length = 255)
    private String module;

    @Column(name = "reason", length = 512)
    private String reason;

    @Lob
    @Column(name = "snapshot")
    private String snapshot;

    @Lob
    @Column(name = "dependencies")
    private String dependencies;

    @Column(name = "purged_at")
    private Instant purgedAt;

    @Column(name = "restore_state", nullable = false, length = 20)
    private String restoreState;

    @Column(name = "restore_error", length = 1000)
    private String restoreError;

    @Column(name = "created_date", nullable = false)
    private Instant createdDate;

    @Column(name = "created_by")
    private String createdBy;

    @Column(name = "last_modified_date", nullable = false)
    private Instant lastModifiedDate;

    @Column(name = "last_modified_by")
    private String lastModifiedBy;
}
