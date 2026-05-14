package com.vn.edufy.infrastructure.util;

import com.vn.edufy.business.dto.keycloak.KeycloakTokenDTO;
import com.vn.edufy.common.constant.KeycloakConstant;
import com.vn.edufy.infrastructure.config.KeycloakConfig;
import org.springframework.http.MediaType;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.reactive.function.client.WebClient;

public class TokenUtil {
    public static KeycloakTokenDTO getAdminAccessToken(KeycloakConfig keycloakConfig, WebClient webClient) {
        String tokenEndpoint = String.format(KeycloakConstant.ADMIN_PATH,
                keycloakConfig.getAuthServerUrl(), keycloakConfig.getAdminRealm());
        MultiValueMap<String, String> userData = new LinkedMultiValueMap<>();
        userData.add(KeycloakConstant.CLIENT_ID, keycloakConfig.getAdminClientId());
        userData.add(KeycloakConstant.GRANT_TYPE, keycloakConfig.getPassword());
        userData.add(KeycloakConstant.USERNAME, keycloakConfig.getUsername());
        userData.add(KeycloakConstant.PASSWORD, keycloakConfig.getPassword());
        return webClient.post()
                .uri(tokenEndpoint)
                .contentType(MediaType.APPLICATION_FORM_URLENCODED)
                .bodyValue(userData)
                .retrieve()
                .bodyToMono(KeycloakTokenDTO.class)
                .block();
    }
}
