package com.vn.edufy.business.dto.feedback;

import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class TutorFeedbackMetricDTO {
    private final String tutorId;
    private final long total;
    private final double average;
    private final long goodCount;
    private final long badCount;
}
