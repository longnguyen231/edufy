package com.vn.edufy.business.dto.student.admin;

import lombok.Builder;
import lombok.Getter;

import java.time.Instant;

@Getter
@Builder
public class StudentProfileUpdateCommandDTO {
    private final String studentId;
    private final String firstName;
    private final String lastName;
    private final String phone;
    private final String avatar;
    private final Instant dateOfBirth;
    private final Boolean verified;
    private final String updatedBy;
    private final String note;
}
