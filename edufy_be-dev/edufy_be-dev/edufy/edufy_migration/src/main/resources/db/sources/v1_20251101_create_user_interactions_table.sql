CREATE TABLE student_interactions
(
    id                 CHAR(36) NOT NULL PRIMARY KEY,
    user_id            VARCHAR(64) NOT NULL,
    item_id            VARCHAR(64) NOT NULL,
    event_type         VARCHAR(32) NOT NULL,
    event_time         TIMESTAMP   NOT NULL,
    session_id         VARCHAR(64),
    event_value        DECIMAL(10, 4),
    source             VARCHAR(32) NOT NULL DEFAULT 'app', -- web, mobile, batch...
    metadata           JSON,                               -- chi tiết bổ sung (ví dụ rating, feedback text)
    created_date       DATETIME             DEFAULT CURRENT_TIMESTAMP,
    last_modified_date DATETIME             DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    created_by         VARCHAR(36),
    last_modified_by   VARCHAR(36),
    is_deleted         BOOLEAN              DEFAULT FALSE,
    INDEX              idx_user_time (user_id, event_time),
    INDEX              idx_item_time (item_id, event_time),
    INDEX              idx_event_type_time (event_type, event_time)
);