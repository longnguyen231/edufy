CREATE TABLE contract_activity_log (
    id CHAR(36) NOT NULL PRIMARY KEY,
    contract_id CHAR(36) NOT NULL,
    actor_id CHAR(36) NULL,
    actor_role VARCHAR(20) NULL,
    action VARCHAR(20) NOT NULL,
    message TEXT NULL,
    metadata JSON NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_contract_activity_contract FOREIGN KEY (contract_id) REFERENCES contract (id),
    KEY idx_contract_activity_created (contract_id, created_at)
);
