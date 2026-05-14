CREATE TABLE bank_accounts (
id CHAR(36) PRIMARY KEY,
entity_id CHAR(36) NOT NULL,
entity_type ENUM('TUTOR', 'STUDENT') NOT NULL,
bank_name VARCHAR(255),
account_name VARCHAR(255),
account_number VARCHAR(100),
bank_bin VARCHAR(50),
short_name VARCHAR(100),
logo VARCHAR(500),
is_default BOOLEAN DEFAULT TRUE,
created_date DATETIME DEFAULT CURRENT_TIMESTAMP,
created_by VARCHAR(36),
last_modified_by VARCHAR(36),
last_modified_date DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
is_deleted BOOLEAN DEFAULT FALSE
);
