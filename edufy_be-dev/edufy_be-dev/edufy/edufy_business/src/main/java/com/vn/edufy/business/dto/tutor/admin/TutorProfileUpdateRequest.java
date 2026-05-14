package com.vn.edufy.business.dto.tutor.admin;

import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

import java.time.Instant;

@Getter
@Setter
public class TutorProfileUpdateRequest {
    @Size(max = 100)
    private String firstName;
    @Size(max = 100)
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
