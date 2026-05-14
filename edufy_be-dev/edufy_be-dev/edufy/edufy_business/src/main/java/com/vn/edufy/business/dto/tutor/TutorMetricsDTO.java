package com.vn.edufy.business.dto.tutor;

import lombok.Builder;
import lombok.Value;

import java.time.Instant;
import java.time.LocalDate;

@Value
@Builder
public class TutorMetricsDTO {
    String tutorId;
    long recommendedCount;
    long boostedCount;
    Instant date;
}
