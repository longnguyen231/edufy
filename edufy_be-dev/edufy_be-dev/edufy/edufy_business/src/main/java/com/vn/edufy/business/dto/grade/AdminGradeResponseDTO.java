package com.vn.edufy.business.dto.grade;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AdminGradeResponseDTO {
    private String id;
    private String name;
    private long subjectCount;
    private long tutorCount;
    private long sessionCount;
}
