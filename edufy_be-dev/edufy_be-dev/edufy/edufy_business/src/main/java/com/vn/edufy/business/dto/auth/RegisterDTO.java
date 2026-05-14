package com.vn.edufy.business.dto.auth;

import lombok.Builder;
import lombok.Getter;
import lombok.Setter;

import java.time.Instant;

@Getter
@Setter
@Builder
public class RegisterDTO {
    private String email;
    private String password;
    private String firstName;
    private String lastName;
    private String phone;
    private Instant dateOfBirth;
}
