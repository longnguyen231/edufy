package com.vn.edufy.infrastructure.entity;

import com.vn.common_core.entity.BaseEntity;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.math.BigDecimal;

@Getter
@Setter
@Entity
@Table(name = "subscription_plans")
public class SubscriptionPlanSql extends BaseEntity {
    @Column(name = "code", nullable = false, length = 50)
    private String code;

    @Column(name = "name", nullable = false, length = 100)
    private String name;

    @Column(name = "description", length = 500)
    private String description;

    @Column(name = "duration_months", nullable = false)
    private Integer durationMonths;

    @Column(name = "weekly_max_sessions", nullable = false)
    private Integer weeklyMaxSessions;

    @Column(name = "deposit_amount", nullable = false, precision = 12, scale = 2)
    private BigDecimal depositAmount;

    @Column(name = "search_boost_weight", nullable = false)
    private Integer searchBoostWeight;

    @Column(name = "refund_eligibility_days", nullable = false)
    private Integer refundEligibilityDays;

    @Column(name = "refund_amount_type", length = 20)
    private String refundAmountType;

    @Column(name = "refund_amount_value", precision = 12, scale = 2)
    private BigDecimal refundAmountValue;

}
