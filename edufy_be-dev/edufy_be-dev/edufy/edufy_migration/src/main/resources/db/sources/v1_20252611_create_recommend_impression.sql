CREATE TABLE recommend_impressions
(
    id                 CHAR(36) PRIMARY KEY,
    user_id            CHAR(36)     NOT NULL,
    variant            VARCHAR(16)  NOT NULL,
    campaign_arn       VARCHAR(255) NOT NULL,
    recommendation_id  VARCHAR(128),
    item_ids           TEXT         NOT NULL,
    created_date       DATETIME DEFAULT CURRENT_TIMESTAMP,
    last_modified_date DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    created_by         VARCHAR(36),
    last_modified_by   VARCHAR(36),
    is_deleted         BOOLEAN  DEFAULT FALSE,
    INDEX              idx_user_time (user_id, created_date),
    INDEX              idx_campaign_time (campaign_arn, created_date),
    INDEX              idx_impressions_created_date (created_date)
);
