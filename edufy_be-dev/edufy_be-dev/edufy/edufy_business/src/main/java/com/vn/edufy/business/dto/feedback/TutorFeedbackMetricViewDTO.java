package com.vn.edufy.business.dto.feedback;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class TutorFeedbackMetricViewDTO {
    private String tutorId;
    private String tutorName;
    private long total;
    private double average;
    private long goodCount;
    private long badCount;
}
