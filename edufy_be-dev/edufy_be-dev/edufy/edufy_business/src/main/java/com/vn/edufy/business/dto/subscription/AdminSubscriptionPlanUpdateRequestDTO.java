package com.vn.edufy.business.dto.subscription;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import lombok.Getter;
import lombok.Setter;

import java.math.BigDecimal;

@Getter
@Setter
public class AdminSubscriptionPlanUpdateRequestDTO {
    private String code;
    private String name;
    private String description;
    @Min(1)
    private Integer durationMonths;
    @Min(0)
    private Integer weeklyMaxSessions;
    @DecimalMin(value = "0.0", inclusive = false)
    private BigDecimal depositAmount;
    private Integer searchBoostWeight;
    @Min(0)
    private Integer refundEligibilityDays;
    private String refundAmountType;
    @DecimalMin(value = "0.0")
    private BigDecimal refundAmountValue;
}
