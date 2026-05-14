package com.vn.edufy.business.domain;

import com.vn.common_core.model.BaseModel;
import com.vn.edufy.common.enums.tutor_subscription.TutorSubscriptionStatus;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import lombok.experimental.SuperBuilder;

import java.math.BigDecimal;
import java.time.Instant;

@Getter
@Setter
@SuperBuilder
@AllArgsConstructor
@NoArgsConstructor
public class TutorSubscription extends BaseModel {
    private String tutorId;
    private String planId;
    private TutorSubscriptionStatus status = TutorSubscriptionStatus.PENDING_PAYMENT;
    private Instant startAt;
    private Instant endAt;
    private Instant refundDeadlineAt;
    private Integer durationMonthsSnapshot;
    private Integer weeklySessionCapSnapshot;
    private Integer boostWeightSnapshot;
    private BigDecimal priceSnapshot;
    private Instant firstBookingAt;
    private String refundNote;
    private boolean current;
}
