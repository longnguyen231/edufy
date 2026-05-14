package com.vn.edufy.business.dto.tutor.admin;

import com.vn.edufy.business.dto.admin.AdminSearchDTO;
import com.vn.edufy.common.enums.tutor.Status;
import com.vn.edufy.common.enums.tutor_subscription.TutorSubscriptionStatus;
import lombok.Builder;
import lombok.Getter;

import java.time.Instant;
import java.util.Collections;
import java.util.Set;

@Getter
@Builder
public class AdminTutorSearchCriteria {
    @Builder.Default
    private AdminSearchDTO adminCriteria = AdminSearchDTO.empty();
    @Builder.Default
    private Set<Status> statuses = Collections.emptySet();
    @Builder.Default
    private Set<String> subjectIds = Collections.emptySet();
    @Builder.Default
    private Set<TutorSubscriptionStatus> subscriptionStatuses = Collections.emptySet();
    @Builder.Default
    private Set<String> planIds = Collections.emptySet();
    private Double ratingFrom;
    private Double ratingTo;
    private Boolean hasActiveSubscription;
    private Boolean banned;

    public Instant getCreatedFrom() {
        return adminCriteria.getCreatedFrom();
    }

    public Instant getCreatedTo() {
        return adminCriteria.getCreatedTo();
    }

    public String getKeyword() {
        return adminCriteria.getKeyword();
    }

    public Boolean getVerified() {
        return adminCriteria.getVerified();
    }

    public Set<String> getPlanIds() {
        return planIds;
    }

    public AdminSearchDTO getAdminCriteria() {
        return adminCriteria;
    }
}
