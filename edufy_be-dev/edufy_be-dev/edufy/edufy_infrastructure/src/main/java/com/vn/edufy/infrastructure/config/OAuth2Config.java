package com.vn.edufy.infrastructure.config;

import lombok.Getter;
import lombok.Setter;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.stereotype.Component;

@Component
@ConfigurationProperties(prefix = "oauth2")
@Getter
@Setter
public class OAuth2Config {
    private String clientId;
    private String clientSecret;
    private String tokenUrl;
    private String redirectUri;
    private String authorizeUrl;
    private String revokeUrl;
}
