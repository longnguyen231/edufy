package com.vn.edufy.common.util;

import com.vn.edufy.common.enums.role.Role;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;

import java.util.List;
import java.util.Map;

public class UserUtil {

    public static String getCurrentUsername() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth instanceof JwtAuthenticationToken jwtAuth) {
            return jwtAuth.getToken().getClaimAsString("preferred_username");
        }
        return auth != null ? auth.getName() : null;
    }

    public static String getCurrentUserId() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth instanceof JwtAuthenticationToken jwtAuth) {
            return jwtAuth.getToken().getClaimAsString("sub");
        }
        return null;
    }
    public static Role getCurrentUserRole() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth instanceof JwtAuthenticationToken jwtAuth) {
            Jwt token = jwtAuth.getToken();
            Map<String, Object> resourceAccess = token.getClaim("resource_access");
            if (resourceAccess != null) {
                Map<String, Object> client = (Map<String, Object>) resourceAccess.get("edufy");
                if (client != null) {
                    List<String> roles = (List<String>) client.get("roles");
                    if (roles != null && !roles.isEmpty()) {
                        return Role.from(roles.get(0));
                    }
                }
            }
            Map<String, Object> realmAccess = token.getClaim("realm_access");
            if (realmAccess != null) {
                List<String> roles = (List<String>) realmAccess.get("roles");
                if (roles != null && !roles.isEmpty()) {
                    return Role.from(roles.get(0));
                }
            }
        }
        return null;
    }
}