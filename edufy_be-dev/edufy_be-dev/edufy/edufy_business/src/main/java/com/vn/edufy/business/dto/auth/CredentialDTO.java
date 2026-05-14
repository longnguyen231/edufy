package com.vn.edufy.business.dto.auth;

import lombok.Builder;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@Builder
public class CredentialDTO {
    private String username;
    private String password;
}
