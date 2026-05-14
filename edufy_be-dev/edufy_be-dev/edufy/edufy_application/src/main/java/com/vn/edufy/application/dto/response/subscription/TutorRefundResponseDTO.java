package com.vn.edufy.application.dto.response.subscription;

import com.vn.edufy.common.enums.tutor_subscription.TutorSubscriptionStatus;
import lombok.Builder;
import lombok.Getter;

import java.math.BigDecimal;
import java.time.Instant;

@Getter
@Builder
public class TutorRefundResponseDTO {
    private final String id;
    private final String tutorId;
    private final String planId;
    private final TutorSubscriptionStatus status;
    private final BigDecimal priceSnapshot;
    private final String refundNote;
    private final Instant createdDate;
    private final Instant lastModifiedDate;
}
