CREATE TABLE contract_version (
    id CHAR(36) NOT NULL PRIMARY KEY,
    contract_id CHAR(36) NOT NULL,
    version_no INT NOT NULL,
    content_html LONGTEXT NULL,
    content_pdf_url VARCHAR(500) NULL,
    locked_at DATETIME NULL,
    locked_by CHAR(36) NULL,
    checksum VARCHAR(64) NULL,
    is_locked TINYINT(1) DEFAULT 0 NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_contract_version_contract FOREIGN KEY (contract_id) REFERENCES contract (id),
    UNIQUE KEY uk_contract_version_no (contract_id, version_no),
    KEY idx_contract_version_locked (contract_id, is_locked)
);
