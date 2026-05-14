package com.vn.edufy.business.domain;

import com.vn.common_core.model.BaseModel;
import lombok.Getter;
import lombok.RequiredArgsConstructor;
import lombok.Setter;
import lombok.experimental.SuperBuilder;

import java.time.Instant;

@Getter
@Setter
@RequiredArgsConstructor
@SuperBuilder
public class Admin extends BaseModel {
    private String username;

    private String email;

    private String firstName;

    private String lastName;

    private String avatar;

    private String phoneNumber;

    private Instant dateOfBirth;

    private String address;

    private Integer gender;

    private String accountId;

    private String role;
}
