package com.vn.edufy.application.dto.request.grade;

import jakarta.validation.constraints.NotBlank;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class UpdateGradeRequestDTO {
    @NotBlank
    private String name;
}
