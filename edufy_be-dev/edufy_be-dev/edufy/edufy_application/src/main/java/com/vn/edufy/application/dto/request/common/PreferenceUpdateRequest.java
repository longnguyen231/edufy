package com.vn.edufy.application.dto.request.common;

import jakarta.validation.constraints.NotEmpty;
import lombok.Getter;
import lombok.Setter;

import java.util.List;

@Getter
@Setter
public class PreferenceUpdateRequest {
    @NotEmpty(message = "Danh sách môn học không được để trống")
    private List<String> subjectIds;
}
