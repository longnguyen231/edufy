package com.vn.edufy.application.dto.response.feedback;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class FeedbackSummaryResponseDTO {
    private long total;
    private long goodCount;
    private long badCount;
    private double average;
}
