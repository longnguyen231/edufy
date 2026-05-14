package com.vn.edufy.business.dto.subject;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class SubjectAdminResponseDTO {
    private String id;
    private String name;
    private String title;
    private String gradeId;
    private Long tutorCount;
    private Long sessionCount;
}
