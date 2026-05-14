package com.vn.edufy.infrastructure.config;

import org.springframework.data.domain.AuditorAware;
import org.springframework.lang.NonNull;
import org.springframework.security.authentication.AnonymousAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;

import java.util.Optional;

@Component
public class AuditingConfig implements AuditorAware<String> {
    private static final String SYSTEM_AUDITOR = "system";

    @Override
    public @NonNull Optional<String> getCurrentAuditor() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || !authentication.isAuthenticated()
                || authentication instanceof AnonymousAuthenticationToken) {
            return Optional.of(SYSTEM_AUDITOR);
        }
        String name = authentication.getName();
        if (!StringUtils.hasText(name)) {
            return Optional.of(SYSTEM_AUDITOR);
        }
        return Optional.of(name);
    }
}
