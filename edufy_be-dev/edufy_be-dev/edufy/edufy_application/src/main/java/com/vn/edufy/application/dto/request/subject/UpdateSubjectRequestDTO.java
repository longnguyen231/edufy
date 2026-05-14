package com.vn.edufy.application.dto.request.subject;

import jakarta.validation.constraints.NotBlank;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class UpdateSubjectRequestDTO {
    @NotBlank
    private String name;
    @NotBlank
    private String title;
    @NotBlank
    private String gradeId;
}
