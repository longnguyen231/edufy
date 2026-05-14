package com.vn.edufy.business.dto.student.admin;

import jakarta.validation.constraints.NotNull;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class StudentStatusUpdateRequestDTO {
    @NotNull
    private StudentAdminStatusDTO status;
}
