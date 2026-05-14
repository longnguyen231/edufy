package com.vn.edufy.business.dto.subscription;

import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
public class AdminSubscriptionPlanDetailResponseDTO extends AdminSubscriptionPlanResponse {
    private SubscriptionPlanMetricsViewDTO metrics;
}
