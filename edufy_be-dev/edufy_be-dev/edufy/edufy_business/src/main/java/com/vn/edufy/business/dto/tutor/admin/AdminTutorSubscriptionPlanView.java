package com.vn.edufy.business.dto.tutor.admin;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class AdminTutorSubscriptionPlanView {
    private String id;
    private String code;
    private String name;
    private String description;
    private Integer durationMonths;
    private Integer weeklyMaxSessions;
    private Integer searchBoostWeight;
    private Integer refundEligibilityDays;
    private String refundAmountType;
    private BigDecimal refundAmountValue;
    private BigDecimal depositAmount;
}
