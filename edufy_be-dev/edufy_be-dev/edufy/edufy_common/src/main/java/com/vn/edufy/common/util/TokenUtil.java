package com.vn.edufy.common.util;

import com.vn.edufy.common.dto.KeycloakUserInfoDTO;
import lombok.RequiredArgsConstructor;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;

import java.util.ArrayList;
import java.util.Collection;
import java.util.List;
import java.util.Map;

@RequiredArgsConstructor
public class TokenUtil {

    public static KeycloakUserInfoDTO getUserInfo(String accessToken, JwtDecoder jwtDecoder) {
        Jwt jwt = jwtDecoder.decode(accessToken);
        String sid = jwt.getClaimAsString("sub");
        String name = jwt.getClaimAsString("name");
        String preferredUsername = jwt.getClaimAsString("preferred_username");
        String givenName = jwt.getClaimAsString("given_name");
        String familyName = jwt.getClaimAsString("family_name");
        String email = jwt.getClaimAsString("email");

        // Get roles from resource_access
        Map<String, Object> resourceAccess = jwt.getClaim("resource_access");
        List<String> rolesForMyClient = new ArrayList<>();
        if (resourceAccess != null) {
            // “edufy” ở đây là tên client / resource mà bạn dùng trong resource_access
            Object clientObj = resourceAccess.get("edufy");
            if (clientObj instanceof Map) {
                @SuppressWarnings("unchecked")
                Map<String, Object> clientAccess = (Map<String, Object>) clientObj;
                Object rolesObj = clientAccess.get("roles");
                if (rolesObj instanceof Collection) {
                    @SuppressWarnings("unchecked")
                    Collection<Object> rolesColl = (Collection<Object>) rolesObj;
                    for (Object o : rolesColl) {
                        if (o != null) {
                            rolesForMyClient.add(o.toString());
                        }
                    }
                }
            }
        }

        return new KeycloakUserInfoDTO(sid, name, preferredUsername, givenName, familyName, email, rolesForMyClient);
    }
}
