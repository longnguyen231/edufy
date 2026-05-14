CREATE TABLE payroll_request_details (
id CHAR(36) PRIMARY KEY,
payroll_request_id CHAR(36) NOT NULL,
session_id CHAR(36) NOT NULL,
amount DECIMAL(10,2) NOT NULL,
created_date DATETIME DEFAULT CURRENT_TIMESTAMP,
created_by VARCHAR(36),
last_modified_date DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
last_modified_by VARCHAR(36),
is_deleted BOOLEAN DEFAULT FALSE,
CONSTRAINT fk_detail_payroll FOREIGN KEY (payroll_request_id)
REFERENCES payroll_requests(id)
ON DELETE CASCADE,
CONSTRAINT fk_detail_session FOREIGN KEY (session_id)
REFERENCES sessions(id)
ON DELETE CASCADE
);
