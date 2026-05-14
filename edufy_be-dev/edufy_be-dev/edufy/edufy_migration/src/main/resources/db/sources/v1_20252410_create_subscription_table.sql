CREATE TABLE subscription_plans
(
    id                      CHAR(36)       NOT NULL PRIMARY KEY,
    code                    VARCHAR(50)    NOT NULL UNIQUE,      -- SILVER, GOLD, PREMIUM...
    name                    VARCHAR(100)   NOT NULL,             -- "Silver", "Gold", ...
    description             VARCHAR(500) NULL,

-- Quyền lợi/benefits cốt lõi
    duration_months         INT            NOT NULL,             -- 4/6/12
    weekly_max_sessions     INT            NOT NULL,             -- 6/8/NULL=>không giới hạn (dùng NULL)
    deposit_amount          DECIMAL(12, 2) NOT NULL,             -- số tiền cọc mặc định

-- Ưu tiên hiển thị khi student tìm tutor
    search_boost_weight     INT            NOT NULL DEFAULT 0,   -- 0 (Silver), 1 (Gold), 2 (Premium)...

-- Chính sách hoàn tiền nếu không có booking
    refund_eligibility_days INT            NOT NULL DEFAULT 30,  -- sau X ngày ko có booking thì đủ điều kiện
    refund_amount_type      ENUM('FULL','PERCENT','FIXED') NULL, -- kiểu hoàn: toàn phần, %
    refund_amount_value     DECIMAL(12, 2) NULL,                 -- nếu PERCENT => 0..100; nếu FIXED => số tiền

    created_date            DATETIME                DEFAULT CURRENT_TIMESTAMP,
    last_modified_date      DATETIME                DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    created_by              VARCHAR(36),
    last_modified_by        VARCHAR(36),
    is_deleted              BOOLEAN                 DEFAULT FALSE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
