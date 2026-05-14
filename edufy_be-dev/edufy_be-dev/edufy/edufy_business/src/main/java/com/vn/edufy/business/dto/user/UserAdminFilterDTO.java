package com.vn.edufy.business.dto.user;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class UserAdminFilterDTO {
    private String keyword;
    private Boolean enabled;
    private String role;
}
