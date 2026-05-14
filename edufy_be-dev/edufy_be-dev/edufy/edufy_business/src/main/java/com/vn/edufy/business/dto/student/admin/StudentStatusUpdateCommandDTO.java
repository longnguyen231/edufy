package com.vn.edufy.business.dto.student.admin;

import lombok.Builder;
import lombok.Getter;

import java.time.Instant;

@Getter
@Builder
public class StudentStatusUpdateCommandDTO {
    private final String studentId;
    private final StudentAdminStatusDTO status;
    private final String changedBy;
    private final String reason;
    private final Instant changedAt;
}
