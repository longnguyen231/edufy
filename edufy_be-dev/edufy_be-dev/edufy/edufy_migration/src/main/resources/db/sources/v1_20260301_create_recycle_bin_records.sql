CREATE TABLE recycle_bin_records (
    id              CHAR(36)      NOT NULL PRIMARY KEY,
    entity_id       VARCHAR(64)     NOT NULL,
    entity_type     VARCHAR(100)    NOT NULL,
    tenant_id       VARCHAR(64)     NULL,
    deleted_by      VARCHAR(64)     NOT NULL,
    deleted_at      TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP,
    module          VARCHAR(255)    NULL,
    reason          VARCHAR(512)    NULL,
    snapshot        LONGTEXT        NULL,
    dependencies    LONGTEXT        NULL,
    purged_at       TIMESTAMP       NULL,
    restore_state   VARCHAR(20)     NOT NULL DEFAULT 'PENDING',
    restore_error   VARCHAR(1000)   NULL,
    created_date    TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by      VARCHAR(64)     NULL,
    last_modified_date TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    last_modified_by  VARCHAR(64)   NULL
);

CREATE INDEX idx_recycle_bin_entity ON recycle_bin_records (entity_type, entity_id);
CREATE INDEX idx_recycle_bin_deleted_at ON recycle_bin_records (deleted_at);
CREATE INDEX idx_recycle_bin_deleted_by ON recycle_bin_records (deleted_by);
CREATE INDEX idx_recycle_bin_tenant ON recycle_bin_records (tenant_id);
