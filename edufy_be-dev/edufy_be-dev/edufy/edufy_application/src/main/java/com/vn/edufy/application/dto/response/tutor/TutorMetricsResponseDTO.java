package com.vn.edufy.application.dto.response.tutor;

import lombok.Builder;
import lombok.Value;

import java.time.Instant;

@Value
@Builder
public class TutorMetricsResponseDTO {
    String tutorId;
    long recommendedCount;
    long boostedCount;
    Instant date;
}
