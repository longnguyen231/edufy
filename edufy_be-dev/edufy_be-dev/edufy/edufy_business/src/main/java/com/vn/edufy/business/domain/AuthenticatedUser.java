package com.vn.edufy.business.domain;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.ToString;

import java.util.Collections;
import java.util.List;
import java.util.Objects;

@Getter
@ToString
@AllArgsConstructor
public class AuthenticatedUser {
    private final String id;
    private final String username;
    private final List<String> roles;

    public List<String> getRoles() {
        return roles == null ? Collections.emptyList() : roles;
    }

    public boolean hasRole(String role) {
        if (role == null) {
            return false;
        }
        String normalized = role.trim().toLowerCase();
        return getRoles().stream()
                .filter(Objects::nonNull)
                .map(r -> r.startsWith("ROLE_") ? r.substring(5) : r)
                .map(String::toLowerCase)
                .anyMatch(normalized::equals);
    }
}
