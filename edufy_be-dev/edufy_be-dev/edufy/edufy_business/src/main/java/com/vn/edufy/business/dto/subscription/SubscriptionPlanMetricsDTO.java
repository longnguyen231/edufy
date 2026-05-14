package com.vn.edufy.business.dto.subscription;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
@AllArgsConstructor
public class SubscriptionPlanMetricsDTO {
    private final String planId;
    private final long totalRegistrations;
    private final long activeCount;
    private final long pendingPaymentCount;
    private final long refundedCount;
    private final long currentUsageCount;

    public static SubscriptionPlanMetricsDTO empty(String planId) {
        return SubscriptionPlanMetricsDTO.builder()
                .planId(planId)
                .totalRegistrations(0)
                .activeCount(0)
                .pendingPaymentCount(0)
                .refundedCount(0)
                .currentUsageCount(0)
                .build();
    }
}
