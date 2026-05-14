package com.vn.edufy.business.dto.subscription;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
@AllArgsConstructor
public class SubscriptionPlanPopularity {
    private final String planId;
    private final long totalRegistrations;
}
