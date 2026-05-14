package com.vn.edufy.business.dto.feedback;

import lombok.Builder;
import lombok.Getter;

import java.time.Instant;

@Getter
@Builder
public class FeedbackSearchCriteriaDTO {
    private final String tutorId;
    private final String studentId;
    private final String keyword;
    private final Double minStar;
    private final Double maxStar;
    private final Instant createdFrom;
    private final Instant createdTo;
}
