package com.vn.edufy.business.dto.subscription;

import com.vn.edufy.common.enums.tutor_subscription.EligibilityReasonCode;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;

@Getter
@Setter
@AllArgsConstructor
@NoArgsConstructor
public class EligibilityDTO {
    private boolean eligible;
    private EligibilityReasonCode reason;
    private Instant endAt;
}
