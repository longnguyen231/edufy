package com.vn.edufy.business.dto.subject;

import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class SubjectMetrics {
    private final String subjectId;
    private final long tutorCount;
    private final long sessionCount;
}
