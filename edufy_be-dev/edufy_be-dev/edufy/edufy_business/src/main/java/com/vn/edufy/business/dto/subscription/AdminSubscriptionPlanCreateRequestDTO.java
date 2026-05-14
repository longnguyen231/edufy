package com.vn.edufy.business.dto.subscription;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Getter;
import lombok.Setter;

import java.math.BigDecimal;

@Getter
@Setter
public class AdminSubscriptionPlanCreateRequestDTO {
    @NotBlank
    private String code;
    @NotBlank
    private String name;
    private String description;
    @NotNull
    @Min(1)
    private Integer durationMonths;
    @NotNull
    @Min(0)
    private Integer weeklyMaxSessions;
    @NotNull
    @DecimalMin(value = "0.0", inclusive = false)
    private BigDecimal depositAmount;
    @NotNull
    private Integer searchBoostWeight;
    @NotNull
    @Min(0)
    private Integer refundEligibilityDays;
    private String refundAmountType;
    @DecimalMin(value = "0.0")
    private BigDecimal refundAmountValue;
}
