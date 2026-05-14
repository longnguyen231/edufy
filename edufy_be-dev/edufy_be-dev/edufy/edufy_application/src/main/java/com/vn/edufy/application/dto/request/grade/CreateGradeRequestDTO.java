package com.vn.edufy.application.dto.request.grade;

import jakarta.validation.constraints.NotBlank;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class CreateGradeRequestDTO {
    @NotBlank
    private String name;
}
