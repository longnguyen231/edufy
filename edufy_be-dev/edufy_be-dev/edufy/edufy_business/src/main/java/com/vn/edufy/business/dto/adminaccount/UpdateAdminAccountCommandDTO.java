package com.vn.edufy.business.dto.adminaccount;

import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class UpdateAdminAccountCommandDTO {
    private final String id;
    private final String firstName;
    private final String lastName;
    private final String email;
}
