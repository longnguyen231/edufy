package com.vn.edufy.business.dto.tutor.admin;

import com.vn.edufy.common.enums.tutor.Status;
import com.vn.edufy.common.enums.tutor_subscription.TutorSubscriptionStatus;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import lombok.Getter;
import lombok.Setter;
import org.springframework.format.annotation.DateTimeFormat;

import java.time.OffsetDateTime;
import java.util.Set;

@Getter
@Setter
public class AdminTutorSearchRequest {
    @Min(0)
    private Integer page = 0;

    @Min(1)
    @Max(200)
    private Integer size = 20;

    private String sort = "createdDate,desc";

    private String search;
    private Set<Status> statuses;
    private Set<String> subjectIds;
    private Boolean verified;
    private Double ratingFrom;
    private Double ratingTo;
    @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME)
    private OffsetDateTime createdFrom;
    @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME)
    private OffsetDateTime createdTo;
    private Boolean hasActiveSubscription;
    private Set<TutorSubscriptionStatus> subscriptionStatuses;
    private Set<String> planIds;
    private Boolean banned;
}
