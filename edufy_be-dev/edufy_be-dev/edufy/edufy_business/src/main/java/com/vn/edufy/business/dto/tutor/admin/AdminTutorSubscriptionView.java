package com.vn.edufy.business.dto.tutor.admin;

import com.vn.edufy.common.enums.tutor_subscription.TutorSubscriptionStatus;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.Instant;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class AdminTutorSubscriptionView {
    private String id;
    private String planId;
    private TutorSubscriptionStatus status;
    private Instant startAt;
    private Instant endAt;
    private Instant refundDeadlineAt;
    private Integer durationMonthsSnapshot;
    private Integer weeklySessionCapSnapshot;
    private Integer boostWeightSnapshot;
    private BigDecimal priceSnapshot;
}
