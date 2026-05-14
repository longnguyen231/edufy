package com.vn.edufy.application.dto.response.grade;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class GradeAdminResponseDTO {
    private String id;
    private String name;
    private Long subjectCount;
    private Long tutorCount;
    private Long sessionCount;
}
