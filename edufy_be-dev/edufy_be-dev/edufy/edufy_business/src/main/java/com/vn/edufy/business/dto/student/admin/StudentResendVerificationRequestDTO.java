package com.vn.edufy.business.dto.student.admin;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class StudentResendVerificationRequestDTO {
    private String note;
    private String performedBy;
}
