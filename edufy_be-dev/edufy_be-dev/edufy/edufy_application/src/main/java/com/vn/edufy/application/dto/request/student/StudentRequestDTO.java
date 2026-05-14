package com.vn.edufy.application.dto.request.student;

import lombok.Getter;
import lombok.Setter;

import java.time.Instant;

@Getter
@Setter
public class StudentRequestDTO {
    private String email;
    private String username;
    private String firstName;
    private String lastName;
    private String avatar;
    private String phone;
    private Instant dateOfBirth;
    private String accountId;
    private boolean isVerified;
}
