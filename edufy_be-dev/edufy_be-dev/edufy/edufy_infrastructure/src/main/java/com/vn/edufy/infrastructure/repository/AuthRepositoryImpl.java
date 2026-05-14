package com.vn.edufy.infrastructure.repository;

import com.nimbusds.oauth2.sdk.GrantType;
import com.vn.common_core.exception.BusinessException;
import com.vn.edufy.business.dto.auth.AuthorizationCodeDTO;
import com.vn.edufy.business.dto.auth.CredentialDTO;
import com.vn.edufy.business.dto.auth.LogoutDTO;
import com.vn.edufy.business.dto.auth.RegisterDTO;
import com.vn.edufy.business.dto.token.RefreshTokenDTO;
import com.vn.edufy.business.dto.token.TokenDTO;
import com.vn.edufy.business.repository.AuthRepository;
import com.vn.edufy.common.constant.KeycloakConstant;
import com.vn.edufy.common.enums.keycloak.ClientID;
import com.vn.edufy.common.util.EmailUtil;
import com.vn.edufy.infrastructure.config.KeycloakConfig;
import com.vn.edufy.infrastructure.config.OAuth2Config;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.*;
import org.springframework.stereotype.Repository;
import org.springframework.web.reactive.function.BodyInserters;
import org.springframework.web.reactive.function.client.WebClient;
import reactor.core.publisher.Mono;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

import static com.vn.edufy.infrastructure.util.TokenUtil.getAdminAccessToken;

@Repository
@Slf4j
@RequiredArgsConstructor
public class AuthRepositoryImpl implements AuthRepository {

    private final KeycloakConfig keycloakConfig;
    private final OAuth2Config oAuth2Config;
    private final WebClient webClient;

    @Override
    public String registerUser(RegisterDTO dto, boolean isEmailVerified) {
        String tokenUrl = String.format(KeycloakConstant.USER_PATH,
                keycloakConfig.getAuthServerUrl(), keycloakConfig.getRealm());
        Map<String, Object> body = new HashMap<>();
        body.put(KeycloakConstant.USERNAME, EmailUtil.getUsernameFromEmail(dto.getEmail()));
        body.put(KeycloakConstant.EMAIL, dto.getEmail());
        body.put(KeycloakConstant.FIRST_NAME, dto.getFirstName());
        body.put(KeycloakConstant.LAST_NAME, dto.getLastName());
        body.put(KeycloakConstant.ENABLED, true);
        body.put(KeycloakConstant.EMAIL_VERIFIED, isEmailVerified);
        Map<String, Object> credential = new HashMap<>();
        credential.put(KeycloakConstant.TYPE, KeycloakConstant.PASSWORD);
        credential.put(KeycloakConstant.VALUE, dto.getPassword());
        credential.put(KeycloakConstant.TEMPORARY, false);
        body.put(KeycloakConstant.CREDENTIALS, List.of(credential));
        ResponseEntity<Void> response = webClient.post()
                .uri(tokenUrl)
                .header(HttpHeaders.AUTHORIZATION, KeycloakConstant.BEAR +
                        getAdminAccessToken(keycloakConfig, webClient).getAccessToken())
                .contentType(MediaType.APPLICATION_JSON)
                .bodyValue(body)
                .retrieve()
                .toBodilessEntity()
                .block();
        if (response != null) {
            String location = response.getHeaders().getFirst(HttpHeaders.LOCATION);
            if (location != null) {
                return location.substring(location.lastIndexOf("/") + 1);
            }
        }
        return null;
    }

    @Override
    public void assignClientRoleToUser(String userId, String roleName) {
        assignClientRole(userId, keycloakConfig.getClientId(), roleName);
    }

    @Override
    public void assignRealmRoleToUser(String userId, String roleName) {
        String resolvedRoleName = roleName != null ? roleName : "manage-users";
        assignClientRole(userId, ClientID.REALM_MANAGEMENT.getClientId(), resolvedRoleName);
    }

    private void assignClientRole(String userId, String clientId, String roleName) {
        String accessToken = getAdminAccessToken(keycloakConfig, webClient).getAccessToken();
        String clientUrl = String.format(KeycloakConstant.ADMIN_REALMS_PATH,
                keycloakConfig.getAuthServerUrl(),
                keycloakConfig.getRealm(),
                clientId);
        var clients = webClient.get()
                .uri(clientUrl)
                .header(HttpHeaders.AUTHORIZATION, KeycloakConstant.BEAR + accessToken)
                .retrieve()
                .bodyToMono(new ParameterizedTypeReference<List<Map<String, Object>>>() {})
                .block();
        if (clients == null || clients.isEmpty()) {
            throw new IllegalStateException("Not found clientId = " + clientId);
        }
        String clientUUID = (String) clients.get(0).get("id");
        String roleUrl = String.format(KeycloakConstant.CLIENT_ROLES_PATH,
                keycloakConfig.getAuthServerUrl(),
                keycloakConfig.getRealm(),
                clientUUID,
                roleName);

        Map<String, Object> role = webClient.get()
                .uri(roleUrl)
                .header(HttpHeaders.AUTHORIZATION, KeycloakConstant.BEAR + accessToken)
                .retrieve()
                .bodyToMono(new ParameterizedTypeReference<Map<String, Object>>() {})
                .block();

        if (role == null) {
            throw new IllegalStateException("Not found '" + roleName + "' in client " + clientId);
        }
        String mappingUrl = String.format(KeycloakConstant.USER_ROLE_MAPPING_CLIENT_PATH,
                keycloakConfig.getAuthServerUrl(),
                keycloakConfig.getRealm(),
                userId,
                clientUUID);
        webClient.post()
                .uri(mappingUrl)
                .header(HttpHeaders.AUTHORIZATION, KeycloakConstant.BEAR + accessToken)
                .contentType(MediaType.APPLICATION_JSON)
                .bodyValue(List.of(role))
                .retrieve()
                .toBodilessEntity()
                .block();
    }

    @Override
    public TokenDTO getToken(AuthorizationCodeDTO authorizationCode) {
        return webClient.post()
                .uri(oAuth2Config.getTokenUrl())
                .header(HttpHeaders.CONTENT_TYPE, MediaType.APPLICATION_FORM_URLENCODED_VALUE)
                .body(BodyInserters.fromFormData(KeycloakConstant.GRANT_TYPE,
                                GrantType.AUTHORIZATION_CODE.getValue())
                        .with(KeycloakConstant.CLIENT_ID, oAuth2Config.getClientId())
                        .with(KeycloakConstant.CLIENT_SECRET, oAuth2Config.getClientSecret())
                        .with(KeycloakConstant.CODE, authorizationCode.getAuthorizationCode())
                        .with(KeycloakConstant.REDIRECT_URI, oAuth2Config.getRedirectUri()))
                .retrieve()
                .onStatus(HttpStatusCode::is4xxClientError, response ->
                        response.bodyToMono(String.class)
                                .flatMap(body -> Mono.error(new BusinessException(
                                        HttpStatus.BAD_REQUEST.value(),
                                        "Invalid authorization request: " + body,
                                        HttpStatus.BAD_REQUEST)))
                )
                .bodyToMono(TokenDTO.class)
                .block();
    }

    @Override
    public TokenDTO getToken(CredentialDTO passwordDTO) {
        return webClient.post()
                .uri(oAuth2Config.getTokenUrl())
                .header(HttpHeaders.CONTENT_TYPE, MediaType.APPLICATION_FORM_URLENCODED_VALUE)
                .body(BodyInserters.fromFormData(KeycloakConstant.GRANT_TYPE,
                                GrantType.PASSWORD.getValue())
                        .with(KeycloakConstant.CLIENT_ID, oAuth2Config.getClientId())
                        .with(KeycloakConstant.CLIENT_SECRET, oAuth2Config.getClientSecret())
                        .with(KeycloakConstant.USERNAME, passwordDTO.getUsername())
                        .with(KeycloakConstant.PASSWORD, passwordDTO.getPassword()))
                .retrieve()
                .onStatus(HttpStatusCode::is4xxClientError, response ->
                        response.bodyToMono(String.class)
                                .flatMap(body -> Mono.error(new BusinessException(
                                        HttpStatus.BAD_REQUEST.value(),
                                        "Mật khẩu cũ không đúng",
                                        HttpStatus.BAD_REQUEST)))
                )
                .bodyToMono(TokenDTO.class)
                .block();
    }

    @Override
    public TokenDTO refreshToken(RefreshTokenDTO refreshToken) {
        return webClient.post()
                .uri(oAuth2Config.getTokenUrl())
                .header(HttpHeaders.CONTENT_TYPE, MediaType.APPLICATION_FORM_URLENCODED_VALUE)
                .body(BodyInserters.fromFormData(KeycloakConstant.GRANT_TYPE,
                                GrantType.REFRESH_TOKEN.getValue())
                        .with(KeycloakConstant.CLIENT_ID, oAuth2Config.getClientId())
                        .with(KeycloakConstant.CLIENT_SECRET, oAuth2Config.getClientSecret())
                        .with(KeycloakConstant.REFRESH_TOKEN, refreshToken.getRefreshToken()))
                .retrieve()
                .onStatus(HttpStatusCode::is4xxClientError, response ->
                        response.bodyToMono(String.class)
                                .flatMap(body -> Mono.error(new BusinessException(
                                        HttpStatus.BAD_REQUEST.value(),
                                        "Invalid refresh token request: " + body,
                                        HttpStatus.BAD_REQUEST)))
                )
                .bodyToMono(TokenDTO.class)
                .block();
    }

    @Override
    public void markEmailVerified(String userId) {
        String url = String.format(KeycloakConstant.USER_BY_ID_PATH,
                keycloakConfig.getAuthServerUrl(), keycloakConfig.getRealm(), userId);
        String adminToken = getAdminAccessToken(keycloakConfig, webClient).getAccessToken();
        WebClient client = WebClient.builder()
                .baseUrl(url)
                .defaultHeader(HttpHeaders.AUTHORIZATION, KeycloakConstant.BEAR + adminToken)
                .defaultHeader(HttpHeaders.CONTENT_TYPE, MediaType.APPLICATION_JSON_VALUE)
                .build();
        client.put()
                .bodyValue(Map.of(KeycloakConstant.EMAIL_VERIFIED, true))
                .retrieve()
                .toBodilessEntity()
                .block();
    }

    @Override
    public void logout(LogoutDTO logoutDTO) {
        webClient.post()
                .uri(String.format(KeycloakConstant.LOGOUT_PATH,
                        keycloakConfig.getAuthServerUrl(), keycloakConfig.getRealm()))
                .header(HttpHeaders.CONTENT_TYPE, MediaType.APPLICATION_FORM_URLENCODED_VALUE)
                .body(BodyInserters.fromFormData(KeycloakConstant.CLIENT_ID, oAuth2Config.getClientId())
                        .with(KeycloakConstant.CLIENT_SECRET, oAuth2Config.getClientSecret())
                        .with(KeycloakConstant.REFRESH_TOKEN, logoutDTO.getRefreshToken()))
                .retrieve()
                .onStatus(HttpStatusCode::isError, response ->
                        response.bodyToMono(String.class)
                                .flatMap(body -> Mono.error(new BusinessException(
                                        HttpStatus.BAD_REQUEST.value(),
                                        "Logout failed: " + body,
                                        HttpStatus.BAD_REQUEST)))
                )
                .toBodilessEntity()
                .block();
    }

    @Override
    public void resetPassword(String userId, String newPassword) {
        String url = String.format(KeycloakConstant.RESET_PASSWORD_PATH,
                keycloakConfig.getAuthServerUrl(),
                keycloakConfig.getRealm(),
                userId);
        String adminToken = getAdminAccessToken(keycloakConfig, webClient).getAccessToken();
        Map<String, Object> passwordBody = Map.of(
                KeycloakConstant.TYPE, KeycloakConstant.PASSWORD,
                KeycloakConstant.VALUE, newPassword,
                KeycloakConstant.TEMPORARY, false
        );
        webClient.put()
                .uri(url)
                .header(HttpHeaders.AUTHORIZATION, KeycloakConstant.BEAR + adminToken)
                .header(HttpHeaders.CONTENT_TYPE, MediaType.APPLICATION_JSON_VALUE)
                .bodyValue(passwordBody)
                .retrieve()
                .onStatus(HttpStatusCode::is4xxClientError, response ->
                        response.bodyToMono(String.class)
                                .flatMap(body -> Mono.error(new BusinessException(
                                        HttpStatus.BAD_REQUEST.value(),
                                        "Không thể đặt lại mật khẩu vì nguyên nhân: " + body,
                                        HttpStatus.BAD_REQUEST)))
                )
                .toBodilessEntity()
                .block();
    }
}
