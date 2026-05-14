package com.vn.edufy.business.dto.subscription;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@AllArgsConstructor
@NoArgsConstructor
public class PlanPopularityItemViewDTO {
    private AdminSubscriptionPlanResponse plan;
    private long totalRegistrations;
}
