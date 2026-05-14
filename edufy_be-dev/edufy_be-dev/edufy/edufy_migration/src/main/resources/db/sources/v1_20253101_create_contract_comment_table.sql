CREATE TABLE contract_comment (
    id CHAR(36) NOT NULL PRIMARY KEY,
    contract_id CHAR(36) NOT NULL,
    author_id CHAR(36) NULL,
    author_role VARCHAR(20) NULL,
    body TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    resolved_at DATETIME NULL,
    CONSTRAINT fk_contract_comment_contract FOREIGN KEY (contract_id) REFERENCES contract (id),
    KEY idx_contract_comment_created (contract_id, created_at)
);
