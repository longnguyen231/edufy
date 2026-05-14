CREATE TABLE transactions
(
    id                 CHAR(36) NOT NULL PRIMARY KEY,
    entity_id          CHAR(36) NULL,
    entity_type        ENUM('ORDER', 'TUTOR_SUBSCRIPTION') NOT NULL,
    message            TEXT NULL,
    transaction_code   NVARCHAR(250) NOT NULL,
    amount             DECIMAL(10, 2) NOT NULL,
    expires_at         DATETIME NULL,
    status             ENUM('PENDING', 'SUCCESS', 'FAILED', 'CANCELLED', 'EXPIRED') NOT NULL DEFAULT 'PENDING',
    created_date       DATETIME DEFAULT CURRENT_TIMESTAMP,
    last_modified_date DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    created_by         VARCHAR(36),
    last_modified_by   VARCHAR(36),
    is_deleted         BOOLEAN DEFAULT FALSE,
    UNIQUE KEY uk_transactions_code (transaction_code),
    INDEX idx_status_expires_at (status, expires_at)
);
