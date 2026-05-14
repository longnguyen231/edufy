package com.vn.edufy.application.config;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.vn.common_core.config.BaseSecurityConfig;
import com.vn.common_core.config.KeycloakJwtAuthenticationConverter;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AuthorizeHttpRequestsConfigurer;

@Configuration
@EnableMethodSecurity
public class SecurityConfig extends BaseSecurityConfig {

    public SecurityConfig(KeycloakJwtAuthenticationConverter keycloakJwtAuthenticationConverter, ObjectMapper objectMapper) {
        super(keycloakJwtAuthenticationConverter, objectMapper);
    }

    @Override
    protected void configureCustomRules(AuthorizeHttpRequestsConfigurer<HttpSecurity>.AuthorizationManagerRequestMatcherRegistry auth) {
        auth
                .requestMatchers("/v1/auth/**",
                        "/ws/**",
                        "v1/otp/**",
                        "/v1/s3/presign",
                        "/v1/tutor-applications",
                        "/v1/subscriptions",
                        "/v1/tutor/subscription/**",
                        "/v1/subjects",
                        "/v1/grades/**",
                        "/tutors/*/approve",
                        "/tutors/*/reject",
                        "/tutor-applications",
                        "/contracts/template/*",
                        "/contracts/*",
                        "/contracts/tutor/**",
                        "/contracts/draft/**",
                        "/contracts/preview/*",
                        "/contracts/sign/*",
                        "/contracts/template/*/download-doc",
                        "/contracts/sign-contract",
                        "/contracts/get-signed-contract",
                        "/contracts/finalize-contract",
                        "/v1/admin/**",
                        "/news/**",
                        "/contracts/finalize-contract",
                        "/v1/sessions/webhook-event-handler",
                        "/v1/demos",
                        "/v1/tutors/top/booked",
                        "/v1/tutors/top/favorite",
                        "/v1/supports"
                ).permitAll();
    }
}
