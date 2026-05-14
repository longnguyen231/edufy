package com.vn.edufy.business.dto.tutor.admin;

import lombok.Builder;
import lombok.Getter;
import lombok.Setter;

import java.time.Instant;

@Getter
@Setter
@Builder
public class TutorProfileUpdateCommand {
    private String tutorId;
    private String firstName;
    private String lastName;
    private Instant dateOfBirth;
    private Integer gender;
    private String phoneNumber;
    private String address;
    private String description;
    private String avatar;
    private String cvUrl;
    private Boolean verified;
    private String updatedBy;
    private String note;
}
