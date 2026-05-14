CREATE TABLE attachments (
id CHAR(36) NOT NULL PRIMARY KEY,
url VARCHAR(500) NULL,
name VARCHAR(100) NULL,
entity_id CHAR(36) NULL,
entity_type ENUM(
            'Message',
            'Tutor',
            'TutorApplication',
            'Contract',
            'ContractSignature',
    'Refund', 'Certificate', 'Session','Payroll') NULL DEFAULT 'message',
mime_type varchar(100) null,
created_date DATETIME DEFAULT CURRENT_TIMESTAMP,
created_by VARCHAR(36),
last_modified_date DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
last_modified_by VARCHAR(36),
is_deleted BOOLEAN DEFAULT FALSE
);
