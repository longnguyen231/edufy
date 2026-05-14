CREATE TABLE notifications (
                               id                  CHAR(36) PRIMARY KEY,
                               sender_id           CHAR(36) NOT NULL,
                               sender_role         ENUM('STUDENT', 'TUTOR', 'ADMIN','SYSTEM') NOT NULL,
                               receiver_id         CHAR(36) NOT NULL,
                               title               VARCHAR(255) NOT NULL,
                               message             TEXT,
                               url                 VARCHAR(255),
                               entity_id           CHAR(36) NOT NULL,
                               entity_type ENUM('ORDER', 'ORDER_ITEM', 'TRANSACTION', 'REFUND', 'BOOKED','SALARY_REQUEST', 'SYSTEM_MESSAGE') NOT NULL,
                               is_read             BOOLEAN DEFAULT FALSE,
                               created_date        DATETIME DEFAULT CURRENT_TIMESTAMP,
                               created_by          VARCHAR(36),
                               last_modified_date  DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                               last_modified_by    VARCHAR(36),
                               is_deleted          BOOLEAN DEFAULT FALSE
);
