package com.vn.edufy.business.dto.student;

import lombok.Getter;
import lombok.Setter;

import java.time.Instant;

@Getter
@Setter
public class StudentDTO {
    private String email;
    private String username;
    private String firstName;
    private String lastName;
    private String avatar;
    private String phone;
    private Instant dateOfBirth;
}
