package com.vn.edufy.business.dto.student.admin;

import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class StudentAdminActionCommandDTO {
    private final String studentId;
    private final String action;
    private final Boolean enabled;
    private final String performedBy;
    private final String note;
}
