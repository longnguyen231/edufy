package com.vn.edufy.application.dto.request.adminaccount;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class AdminAccountSearchRequestDTO {
    private String keyword;
    private Boolean enabled;
    private Boolean emailVerified;
    private String role;
}
