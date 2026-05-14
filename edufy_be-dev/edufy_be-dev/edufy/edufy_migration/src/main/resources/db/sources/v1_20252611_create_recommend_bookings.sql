CREATE TABLE recommend_bookings
(
    id                 CHAR(36) PRIMARY KEY,
    user_id            CHAR(36)     NOT NULL,
    variant            VARCHAR(32)  NOT NULL, -- A/B
    campaign_arn       VARCHAR(512) NOT NULL,
    recommendation_id  VARCHAR(128) NOT NULL,
    item_id            CHAR(36)     NOT NULL, -- tutor được book
    session_id         CHAR(36) NULL,         -- nếu bạn có id buổi học
    order_id           CHAR(36) NULL,         -- nếu có id order
    created_date       DATETIME DEFAULT CURRENT_TIMESTAMP,
    last_modified_date DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    created_by         VARCHAR(36),
    last_modified_by   VARCHAR(36),
    is_deleted         BOOLEAN  DEFAULT FALSE,
    INDEX              idx_booking_user_variant (user_id, variant),
    INDEX              idx_booking_reco (recommendation_id),
    INDEX              idx_booking_item (item_id),
    INDEX              idx_booking_created_date (created_date)
);
