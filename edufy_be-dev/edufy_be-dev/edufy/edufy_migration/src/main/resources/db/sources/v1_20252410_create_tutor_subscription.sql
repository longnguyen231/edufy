CREATE TABLE tutor_subscriptions
(
    id                          CHAR(36) PRIMARY KEY,
    tutor_id                    CHAR(36)       NOT NULL,
    plan_id                     CHAR(36)       NOT NULL,

    -- Trạng thái & vòng đời
    status                      ENUM('PENDING_PAYMENT','ACTIVE','EXPIRED',
                                        'REFUND_REQUESTED','REFUNDED','REFUND_REJECTED','CANCELLED','FAILED')
                                        NOT NULL DEFAULT 'PENDING_PAYMENT',

    -- Gói này khi nào bắt đầu, kết thúc và tutor đủ đk để refund
    start_at                    DATETIME NULL,
    end_at                      DATETIME NULL,
    refund_deadline_at          DATETIME NULL,

    -- Ảnh chụp nếu sau này thay đổi chính sách.
    duration_months_snapshot    INT            NOT NULL,
    weekly_session_cap_snapshot INT NULL,                -- NULL = unlimited
    boost_weight_snapshot       INT            NOT NULL DEFAULT 0,
    price_snapshot              DECIMAL(12, 2) NOT NULL,

    -- Theo dõi điều kiện hoàn tiền (để job xét)
    first_booking_at            DATETIME NULL,           -- null = chưa từng có lịch
    refund_note                 VARCHAR(500) NULL,

    -- “Đánh dấu” gói hiện hành (bạn enforce bằng logic ứng dụng)
    is_current                  TINYINT(1) NOT NULL DEFAULT 0,

    created_date                DATETIME                DEFAULT CURRENT_TIMESTAMP,
    last_modified_date          DATETIME                DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    created_by                  VARCHAR(36),
    last_modified_by            VARCHAR(36),
    is_deleted                  BOOLEAN                 DEFAULT FALSE,

    CONSTRAINT fk_tsub_tutor FOREIGN KEY (tutor_id) REFERENCES tutors (id),
    CONSTRAINT fk_tsub_plan FOREIGN KEY (plan_id) REFERENCES subscription_plans (id),

    INDEX                       idx_tsub_tutor (tutor_id),
    INDEX                       idx_tsub_status_end (status, end_at),
    INDEX                       idx_tsub_refund_deadline (status, refund_deadline_at),
    INDEX                       idx_tsub_current (tutor_id, is_current)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

ALTER TABLE tutor_subscriptions
    ADD UNIQUE KEY uq_tutor_one_current (tutor_id, is_current);

