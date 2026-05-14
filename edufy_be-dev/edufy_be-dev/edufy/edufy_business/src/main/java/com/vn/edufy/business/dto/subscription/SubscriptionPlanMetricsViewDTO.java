package com.vn.edufy.business.dto.subscription;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@AllArgsConstructor
@NoArgsConstructor
public class SubscriptionPlanMetricsViewDTO {
    private long totalRegistrations;
    private long activeCount;
    private long pendingPaymentCount;
    private long refundedCount;
    private long currentUsageCount;
}
