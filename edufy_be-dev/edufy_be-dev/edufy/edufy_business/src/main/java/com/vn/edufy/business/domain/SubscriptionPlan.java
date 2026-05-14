package com.vn.edufy.business.domain;

import com.vn.common_core.model.BaseModel;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import lombok.experimental.SuperBuilder;

import java.math.BigDecimal;

@Getter
@Setter
@SuperBuilder
@NoArgsConstructor
@AllArgsConstructor
public class SubscriptionPlan extends BaseModel {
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
