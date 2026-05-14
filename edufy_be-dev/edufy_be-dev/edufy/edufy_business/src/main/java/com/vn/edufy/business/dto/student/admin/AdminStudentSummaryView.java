package com.vn.edufy.business.dto.student.admin;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import lombok.experimental.SuperBuilder;

import java.time.Instant;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@SuperBuilder
public class AdminStudentSummaryView {
    private String id;
    private String username;
    private String email;
    private String firstName;
    private String lastName;
    private String phone;
    private String avatar;
    private Instant dateOfBirth;
    private StudentAdminStatusDTO status;
    private boolean verified;
    private boolean vip;
    private boolean highRisk;
    private boolean locked;
    private Instant createdDate;
    private Instant lastModifiedDate;
}
