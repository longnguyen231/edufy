CREATE TABLE messages (
id CHAR(36) NOT NULL PRIMARY KEY,
message TEXT NULL,
sender_id CHAR(36) NOT NULL,
receiver_id CHAR(36) NOT NULL,
is_read BOOLEAN DEFAULT FALSE,
created_date DATETIME DEFAULT CURRENT_TIMESTAMP,
last_modified_date DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
created_by VARCHAR(36),
last_modified_by VARCHAR(36),
is_deleted BOOLEAN DEFAULT FALSE
);

CREATE INDEX idx_message_pair ON messages(sender_id, receiver_id, created_date);
