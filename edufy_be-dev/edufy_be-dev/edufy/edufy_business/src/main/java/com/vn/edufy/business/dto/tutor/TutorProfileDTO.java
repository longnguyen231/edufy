package com.vn.edufy.business.dto.tutor;

import lombok.Getter;
import lombok.Setter;

import java.time.Instant;

@Getter
@Setter
public class TutorProfileDTO {
    private String id;
    private String username;
    private String email;
    private Instant dateOfBirth;
    private String phoneNumber;
    private String firstName;
    private String lastName;
    private String avatar;
    private String description;
    private String cvUrl;
    private String address;
    private Integer gender;
    private String strength;
    private String weakness;
    private String experience;
}
