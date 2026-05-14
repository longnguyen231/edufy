package com.vn.edufy.common.dto;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.Setter;
import lombok.ToString;

import java.util.List;

@Getter
@Setter
@ToString
@AllArgsConstructor
public class KeycloakUserInfoDTO {
    private String sid;
    private String name;
    private String preferredUsername;
    private String givenName;
    private String familyName;
    private String email;
    private List<String> roles;
}

