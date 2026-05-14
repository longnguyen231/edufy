package com.vn.edufy.business.dto.tutor;

import lombok.AllArgsConstructor;
import lombok.Getter;

@Getter
@AllArgsConstructor
public class TutorStudentCountDTO {
    private final String tutorId;
    private final long studentCount;
}
