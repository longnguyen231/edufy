package com.vn.edufy.infrastructure.entity;

import com.vn.common_core.entity.BaseEntity;
import com.vn.edufy.common.enums.tutor_subscription.TutorSubscriptionStatus;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.Instant;

@Getter
@Setter
@Entity
@Table(name = "tutor_subscriptions")
public class TutorSubscriptionSql extends BaseEntity {
    @Column(name = "tutor_id", nullable = false)
    private String tutorId;

    @Column(name = "plan_id", nullable = false)
    private String planId;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false)
    private TutorSubscriptionStatus status;

    @Column(name = "start_at")
    private Instant startAt;

    @Column(name = "end_at")
    private Instant endAt;

    @Column(name = "refund_deadline_at")
    private Instant refundDeadlineAt;

    @Column(name = "duration_months_snapshot", nullable = false)
    private Integer durationMonthsSnapshot;

    @Column(name = "weekly_session_cap_snapshot")
    private Integer weeklySessionCapSnapshot;

    @Column(name = "boost_weight_snapshot", nullable = false)
    private Integer boostWeightSnapshot;

    @Column(name = "price_snapshot", nullable = false, precision = 12, scale = 2)
    private BigDecimal priceSnapshot;

    @Column(name = "first_booking_at")
    private Instant firstBookingAt;

    @Column(name = "refund_note", length = 500)
    private String refundNote;

    @Column(name = "is_current", nullable = false)
    private Boolean isCurrent = false;

}