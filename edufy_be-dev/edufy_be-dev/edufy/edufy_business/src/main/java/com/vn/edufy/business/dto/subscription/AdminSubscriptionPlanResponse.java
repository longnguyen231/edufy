package com.vn.edufy.business.dto.subscription;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.Instant;

@Getter
@Setter
@AllArgsConstructor
@NoArgsConstructor
public class AdminSubscriptionPlanResponse {
    private String id;
    private String code;
    private String name;
    private String description;
    private Integer durationMonths;
    private Integer weeklyMaxSessions;
    private BigDecimal depositAmount;
    private Integer searchBoostWeight;
    private Integer refundEligibilityDays;
    private String refundAmountType;
    private BigDecimal refundAmountValue;
    private Boolean isDeleted;
    private Instant createdDate;
    private Instant lastModifiedDate;
}
