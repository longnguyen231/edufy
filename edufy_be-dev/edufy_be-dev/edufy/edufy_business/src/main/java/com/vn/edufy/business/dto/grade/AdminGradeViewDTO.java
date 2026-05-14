package com.vn.edufy.business.dto.grade;

import com.vn.edufy.business.domain.Grade;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AdminGradeViewDTO {
    private Grade grade;
    private long subjectCount;
    private long tutorCount;
    private long sessionCount;
}
