package com.vn.edufy.business.dto.adminaccount;

import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class CreateAdminAccountCommandDTO {
    private final String email;
    private final String firstName;
    private final String lastName;
    private final String password;
    private final String role;
    private final Boolean sendVerifyEmail;
}
