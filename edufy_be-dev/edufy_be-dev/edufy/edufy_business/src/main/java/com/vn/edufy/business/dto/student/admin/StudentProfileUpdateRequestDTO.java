package com.vn.edufy.business.dto.student.admin;

import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

import java.time.Instant;

@Getter
@Setter
public class StudentProfileUpdateRequestDTO {
    @Size(max = 100)
    private String firstName;
    @Size(max = 100)
    private String lastName;
    @Size(max = 20)
    private String phone;
    @Size(max = 255)
    private String avatar;
    private Instant dateOfBirth;
    private Boolean verified;
}
