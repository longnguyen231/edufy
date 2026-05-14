CREATE TABLE recommend_clicks
(
    id                 CHAR(36) PRIMARY KEY,
    user_id            CHAR(36)     NOT NULL,
    variant            VARCHAR(32)  NOT NULL, -- A/B lúc hiển thị
    campaign_arn       VARCHAR(512) NOT NULL,
    recommendation_id  VARCHAR(128) NOT NULL,
    item_id            CHAR(36)     NOT NULL,
    created_date       DATETIME DEFAULT CURRENT_TIMESTAMP,
    last_modified_date DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    created_by         VARCHAR(36),
    last_modified_by   VARCHAR(36),
    is_deleted         BOOLEAN  DEFAULT FALSE,
    INDEX              idx_click_user_variant (user_id, variant),
    INDEX              idx_click_reco (recommendation_id),
    INDEX              idx_click_item (item_id),
    INDEX              idx_click_created_date (created_date)
);
