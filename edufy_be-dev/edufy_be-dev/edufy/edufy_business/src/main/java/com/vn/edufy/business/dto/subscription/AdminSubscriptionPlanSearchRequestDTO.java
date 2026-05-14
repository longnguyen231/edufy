package com.vn.edufy.business.dto.subscription;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class AdminSubscriptionPlanSearchRequestDTO {
    private String keyword;
    private Integer durationFrom;
    private Integer durationTo;
    private Integer weeklyMaxSessions;
    private Integer searchBoostWeightFrom;
    private Integer searchBoostWeightTo;
    private String refundAmountType;
    private Boolean includeDeleted;

    @Min(0)
    private Integer page = 0;

    @Min(1)
    @Max(200)
    private Integer size = 20;

    private String sort = "createdDate,desc";
}
