package com.vn.edufy.business.dto.feedback;

import lombok.Builder;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@Builder
public class FeedbackAvgDTO {
    private String tutorId;
    private Integer total;
    private Double average;
    private StarCount ratingDistribution;
}
