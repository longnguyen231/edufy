package com.vn.edufy.application.dto.response.feedback;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class TutorFeedbackMetricResponseDTO {
    private String tutorId;
    private String tutorName;
    private long total;
    private double average;
    private long goodCount;
    private long badCount;
}
