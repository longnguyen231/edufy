package com.vn.edufy.business.dto.feedback;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.domain.Page;

import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AdminFeedbackAggregateDTO {
    private Page<FeedbackDTO> feedbackPage;
    private FeedbackSummaryMetricsDTO summary;
    private List<TutorFeedbackMetricViewDTO> topPositive;
    private List<TutorFeedbackMetricViewDTO> topNegative;
}
