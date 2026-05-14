package com.vn.edufy.application.dto.response.feedback;

import com.vn.edufy.application.dto.response.common.PageResponse;
import com.vn.edufy.business.dto.feedback.FeedbackDTO;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.util.List;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class AdminFeedbackPageResponseDTO {
    private PageResponse<FeedbackDTO> page;
    private FeedbackSummaryResponseDTO summary;
    private List<TutorFeedbackMetricResponseDTO> topPositiveTutors;
    private List<TutorFeedbackMetricResponseDTO> topNegativeTutors;
}
