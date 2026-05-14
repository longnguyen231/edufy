package com.vn.common_core.config;

import lombok.extern.slf4j.Slf4j;
import org.springframework.core.convert.converter.Converter;
import org.springframework.lang.NonNull;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.stereotype.Component;

import java.util.*;
import java.util.stream.Collectors;

@Slf4j
@Component
public class KeycloakJwtAuthenticationConverter implements Converter<Jwt, JwtAuthenticationToken> {
    @Override
    public JwtAuthenticationToken convert(@NonNull Jwt jwt) {
        Collection<GrantedAuthority> authorities = extractAuthorities(jwt);
        String principalName = jwt.getClaimAsString("preferred_username");
        log.debug("Converting JWT for user: {} with authorities: {}", principalName, authorities);
        return new JwtAuthenticationToken(jwt, authorities, principalName);
    }

    private Collection<GrantedAuthority> extractAuthorities(Jwt jwt) {
        Set<GrantedAuthority> authorities = new HashSet<>();
        extractClientRoles(jwt, authorities);
        extractGroups(jwt, authorities);
        extractUsers(jwt, authorities);
        return authorities;
    }

    @SuppressWarnings("unchecked")
    private void extractClientRoles(Jwt jwt, Set<GrantedAuthority> authorities) {
        Map<String, Object> resourceAccess = jwt.getClaim("resource_access");
        if (resourceAccess != null && !resourceAccess.isEmpty()) {
            resourceAccess.forEach((clientId, clientRoles) -> {
                if (clientRoles instanceof Map) {
                    Map<String, Object> roleMap = (Map<String, Object>) clientRoles;
                    if (roleMap.containsKey("roles")) {
                        List<String> roles = (List<String>) roleMap.get("roles");
                        roles.stream()
                                .filter(Objects::nonNull)
                                .map(role -> "ROLE_" + role.toUpperCase())
                                .map(SimpleGrantedAuthority::new)
                                .forEach(authorities::add);
                        log.debug("Extracted client roles for {}: {}", clientId, roles);
                    }
                }
            });
        }
    }

    private void extractGroups(Jwt jwt, Set<GrantedAuthority> authorities) {
        List<String> groups = jwt.getClaim("groups");
        if (groups == null || groups.isEmpty()) {
            log.debug("No groups found in JWT");
            return;
        }
        log.debug("Raw groups from JWT: {}", groups);
        Set<GrantedAuthority> groupAuthorities = groups.stream()
                .filter(Objects::nonNull)
                .filter(group -> !group.trim().isEmpty())
                .map(group -> {
                    String cleanGroup = group.replaceAll("^/+", "")
                            .replaceAll("\\s+", "_")
                            .toUpperCase();
                    return new SimpleGrantedAuthority("ROLE_" + cleanGroup);
                })
                .collect(Collectors.toSet());
        authorities.addAll(groupAuthorities);
        log.debug("Extracted {} group authorities: {}", groupAuthorities.size(), groupAuthorities);
    }

    @SuppressWarnings("unchecked")
    private void extractUsers(Jwt jwt, Set<GrantedAuthority> authorities) {
        Map<String, Object> authorization = jwt.getClaim("authorization");
        if (authorization == null) {
            log.debug("No authorization claim found - User Policy will use fallback mode");
            return;
        }
        List<Map<String, Object>> permissions = (List<Map<String, Object>>) authorization.get("permissions");
        if (permissions != null && !permissions.isEmpty()) {
            permissions.forEach(permission -> {
                String resourceName = (String) permission.get("resource_name");
                List<String> scopes = (List<String>) permission.get("scopes");
                if (resourceName != null) {
                    authorities.add(new SimpleGrantedAuthority("ROLE_" + resourceName.toUpperCase()));
                }
                if (scopes != null) {
                    scopes.forEach(scope -> {
                        authorities.add(new SimpleGrantedAuthority("ROLE_" + scope.toUpperCase()));
                        if (resourceName != null) {
                            authorities.add(new SimpleGrantedAuthority("ROLE_" + resourceName.toUpperCase() + ":" + scope.toUpperCase()));
                        }
                    });
                }
            });
            log.debug("Extracted {} authorization permissions", permissions.size());
        }
    }
}
