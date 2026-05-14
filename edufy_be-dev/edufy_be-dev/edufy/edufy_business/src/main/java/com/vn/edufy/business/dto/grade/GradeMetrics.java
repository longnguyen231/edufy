package com.vn.edufy.business.dto.grade;

import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class GradeMetrics {
    private final String gradeId;
    private final long subjectCount;
    private final long tutorCount;
    private final long sessionCount;
}
