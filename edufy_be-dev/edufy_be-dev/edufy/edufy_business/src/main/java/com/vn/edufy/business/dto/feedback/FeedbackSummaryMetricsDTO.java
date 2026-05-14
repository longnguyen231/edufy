package com.vn.edufy.business.dto.feedback;

import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class FeedbackSummaryMetricsDTO {
    private final long total;
    private final long goodCount;
    private final long badCount;
    private final double average;
}
