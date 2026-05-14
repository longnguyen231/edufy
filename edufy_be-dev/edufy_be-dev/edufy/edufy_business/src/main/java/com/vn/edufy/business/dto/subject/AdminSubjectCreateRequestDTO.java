package com.vn.edufy.business.dto.subject;

import jakarta.validation.constraints.NotBlank;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class AdminSubjectCreateRequestDTO {
    @NotBlank
    private String name;
    @NotBlank
    private String title;
    @NotBlank
    private String gradeId;
}
