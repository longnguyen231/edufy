package com.vn.edufy.business.dto.subject;

import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class SubjectSearchCriteria {
    private final String keyword;
    private final String gradeId;
}
