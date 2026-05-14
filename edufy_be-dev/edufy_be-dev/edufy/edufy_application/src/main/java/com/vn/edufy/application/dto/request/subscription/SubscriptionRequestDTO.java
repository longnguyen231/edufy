package com.vn.edufy.application.dto.request.subscription;

import lombok.Getter;
import lombok.Setter;

import java.math.BigDecimal;

@Getter
@Setter
public class SubscriptionRequestDTO {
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
}
