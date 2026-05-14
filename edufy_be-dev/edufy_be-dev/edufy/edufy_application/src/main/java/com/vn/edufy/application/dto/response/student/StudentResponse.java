package com.vn.edufy.application.dto.response.student;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class StudentResponse {
    private String id;
    private String email;
    private String username;
    private String firstName;
    private String lastName;
    private String phone;
    private String avatar;
    private String dateOfBirth;
}
