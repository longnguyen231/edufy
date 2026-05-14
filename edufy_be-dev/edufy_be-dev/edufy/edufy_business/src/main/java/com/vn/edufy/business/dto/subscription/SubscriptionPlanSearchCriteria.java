package com.vn.edufy.business.dto.subscription;

import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class SubscriptionPlanSearchCriteria {
    private final String keyword;
    private final Integer durationFrom;
    private final Integer durationTo;
    private final Integer weeklyMaxSessions;
    private final Integer searchBoostWeightFrom;
    private final Integer searchBoostWeightTo;
    private final String refundAmountType;
    private final Boolean includeDeleted;
}
