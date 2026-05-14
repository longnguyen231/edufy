package com.vn.edufy.business.dto.tutor.admin;

import com.vn.edufy.common.enums.tutor.Status;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;
import java.util.List;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class AdminTutorSummaryView {
    private String id;
    private String username;
    private String email;
    private String firstName;
    private String lastName;
    private String phoneNumber;
    private String address;
    private Integer gender;
    private Status status;
    private boolean verified;
    private Instant bannedUntil;
    private Instant createdDate;
    private Instant lastModifiedDate;
    private Double averageRating;
    private Long reviewCount;
    private Integer subscriptionBoostWeight;
    private Double cancellationRate;
    private Long totalSessions;
    private Long completedSessions;
    private Long cancelledSessions;
    private List<AdminTutorSubjectView> subjects;
    private AdminTutorSubscriptionView currentSubscription;
}
