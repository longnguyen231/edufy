package com.vn.edufy.common.enums.keycloak;

import lombok.AllArgsConstructor;
import lombok.Getter;

@Getter
@AllArgsConstructor
public enum ClientID {
    EDUFY("edufy"),
    REALM_MANAGEMENT("realm-management");
    private final String clientId;
}
