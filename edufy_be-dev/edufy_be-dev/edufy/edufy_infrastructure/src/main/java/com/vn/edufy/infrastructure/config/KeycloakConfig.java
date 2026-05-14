package com.vn.edufy.infrastructure.config;

import lombok.Getter;
import lombok.Setter;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.stereotype.Component;

@Component
@ConfigurationProperties(prefix = "keycloak")
@Getter
@Setter
public class KeycloakConfig {
    private String authServerUrl;
    private String realm;
    private String adminClientId;
    private String clientId;
    private String username;
    private String password;
    private String adminRealm;
    private String adminServiceClientId;
    private String adminServiceClientSecret;
    private String adminRoleName;
}
