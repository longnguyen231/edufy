package com.vn.edufy.business.dto.tutor.admin;

import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;
import java.util.List;

@Getter
@Setter
@NoArgsConstructor
public class AdminTutorDetailView extends AdminTutorSummaryView {
    private Instant dateOfBirth;
    private String description;
    private String avatar;
    private String cvUrl;
    private Boolean hasSubscription;
    private AdminTutorSubscriptionPlanView currentPlan;
    private TutorMetricsView metrics;
}
