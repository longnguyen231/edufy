package com.vn.edufy.application.dto.response.subscription;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;

@Getter
@Setter
@AllArgsConstructor
@NoArgsConstructor
public class SubscriptionResponseDTO {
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
}
