package com.vn.edufy.infrastructure.port;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.node.ObjectNode;
import com.vn.common_core.exception.BusinessException;
import com.vn.edufy.business.dto.adminaccount.CreateAdminAccountCommandDTO;
import com.vn.edufy.business.dto.adminaccount.UpdateAdminAccountCommandDTO;
import com.vn.edufy.common.util.EmailUtil;
import com.vn.edufy.business.dto.adminaccount.AdminAccountDTO;
import com.vn.edufy.business.dto.adminaccount.AdminAccountSearchCriteriaDTO;
import com.vn.edufy.business.port.KeycloakAdminPort;
import com.vn.edufy.common.constant.KeycloakConstant;
import com.vn.edufy.infrastructure.config.KeycloakConfig;
import com.vn.edufy.infrastructure.util.TokenUtil;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;
import org.springframework.web.reactive.function.client.WebClient;
import org.springframework.core.ParameterizedTypeReference;

import java.time.Instant;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.stream.Collectors;

@Component
@RequiredArgsConstructor
public class KeycloakAdminPortImpl implements KeycloakAdminPort {

    private final KeycloakConfig keycloakConfig;
    private final WebClient webClient;

    @Override
    public AdminAccountDTO createAdmin(CreateAdminAccountCommandDTO command) {
        String token = adminToken();
        Map<String, Object> body = Map.of(
                KeycloakConstant.USERNAME, EmailUtil.getUsernameFromEmail(command.getEmail()),
                KeycloakConstant.EMAIL, command.getEmail(),
                KeycloakConstant.FIRST_NAME, command.getFirstName(),
                KeycloakConstant.LAST_NAME, command.getLastName(),
                KeycloakConstant.ENABLED, Boolean.FALSE,
                KeycloakConstant.EMAIL_VERIFIED, Boolean.TRUE.equals(command.getSendVerifyEmail())
        );
        webClient.post()
                .uri(String.format(KeycloakConstant.USER_PATH, keycloakConfig.getAuthServerUrl(), keycloakConfig.getRealm()))
                .header(HttpHeaders.AUTHORIZATION, KeycloakConstant.BEAR + token)
                .bodyValue(body)
                .retrieve()
                .onStatus(HttpStatusCode::isError, response -> response.createException().flatMap(e -> {
                    throw new BusinessException(HttpStatus.BAD_REQUEST.value(), "Failed to create admin", HttpStatus.BAD_REQUEST);
                }))
                .toBodilessEntity()
                .block();
        return findByEmail(command.getEmail());
    }

    @Override
    public AdminAccountDTO updateAdmin(UpdateAdminAccountCommandDTO command) {
        String token = adminToken();
        webClient.put()
                .uri(String.format(KeycloakConstant.USER_BY_ID_PATH, keycloakConfig.getAuthServerUrl(), keycloakConfig.getRealm(), command.getId()))
                .header(HttpHeaders.AUTHORIZATION, KeycloakConstant.BEAR + token)
                .bodyValue(buildUpdateBody(command))
                .retrieve()
                .toBodilessEntity()
                .block();
        return getById(command.getId());
    }

    @Override
    public void setEnabled(String id, boolean enabled) {
        String token = adminToken();
        webClient.get()
                .uri(String.format(KeycloakConstant.USER_BY_ID_PATH, keycloakConfig.getAuthServerUrl(), keycloakConfig.getRealm(), id))
                .header(HttpHeaders.AUTHORIZATION, KeycloakConstant.BEAR + token)
                .retrieve()
                .bodyToMono(JsonNode.class)
                .flatMap(userJson -> {
                    ((ObjectNode) userJson).put(KeycloakConstant.ENABLED, enabled);

                    return webClient.put()
                            .uri(String.format(KeycloakConstant.USER_BY_ID_PATH, keycloakConfig.getAuthServerUrl(), keycloakConfig.getRealm(), id))
                            .header(HttpHeaders.AUTHORIZATION, KeycloakConstant.BEAR + token)
                            .bodyValue(userJson)
                            .retrieve()
                            .bodyToMono(Void.class);
                })
                .block();

    }

    @Override
    public void verifyEmail(String id) {
        String token = adminToken();
        webClient.put()
                .uri(String.format(KeycloakConstant.USER_BY_ID_PATH, keycloakConfig.getAuthServerUrl(), keycloakConfig.getRealm(), id))
                .header(HttpHeaders.AUTHORIZATION, KeycloakConstant.BEAR + token)
                .bodyValue(Map.of(KeycloakConstant.EMAIL_VERIFIED, true))
                .retrieve()
                .toBodilessEntity()
                .block();
    }

    @Override
    public void assignRoles(String id, Set<String> roles) {
        if (roles == null || roles.isEmpty()) {
            return;
        }
        String token = adminToken();
        for (String role : roles) {
            Map<String, Object> roleBody = Map.of(
                    "name", role,
                    "clientRole", false
            );
            webClient.post()
                    .uri(String.format(KeycloakConstant.USER_ROLE_MAPPING_REALM_PATH, keycloakConfig.getAuthServerUrl(), keycloakConfig.getRealm(), id))
                    .header(HttpHeaders.AUTHORIZATION, KeycloakConstant.BEAR + token)
                    .bodyValue(List.of(roleBody))
                    .retrieve()
                    .toBodilessEntity()
                    .block();
        }
    }

    @Override
    public AdminAccountDTO getById(String id) {
        String token = adminToken();
        Map<String, Object> user = webClient.get()
                .uri(String.format(KeycloakConstant.USER_BY_ID_PATH, keycloakConfig.getAuthServerUrl(), keycloakConfig.getRealm(), id))
                .header(HttpHeaders.AUTHORIZATION, KeycloakConstant.BEAR + token)
                .retrieve()
                .bodyToMono(new ParameterizedTypeReference<Map<String, Object>>() {
                })
                .blockOptional()
                .orElse(null);
        return mapToDto(user, fetchRoles(id, token));
    }

    @Override
    public Page<AdminAccountDTO> search(AdminAccountSearchCriteriaDTO criteria, Pageable pageable) {
        String token = adminToken();
        String role = StringUtils.hasText(criteria.getRole()) ? criteria.getRole() : "ADMIN";
        List<Map<String, Object>> users = webClient.get()
                .uri(builder -> builder
                        .path(String.format("/admin/realms/%s/roles/%s/users", keycloakConfig.getRealm(), role))
                        .queryParam("first", pageable.getPageNumber() * pageable.getPageSize())
                        .queryParam("max", pageable.getPageSize())
                        .build())
                .header(HttpHeaders.AUTHORIZATION, KeycloakConstant.BEAR + token)
                .retrieve()
                .bodyToMono(new ParameterizedTypeReference<List<Map<String, Object>>>() {
                })
                .blockOptional()
                .orElse(Collections.emptyList());
        List<AdminAccountDTO> filtered = users.stream()
                .map(u -> mapToDto(u, fetchRoles((String) u.get("id"), token)))
                .filter(Objects::nonNull)
                .filter(u -> criteria.getEnabled() == null || Objects.equals(criteria.getEnabled(), u.getEnabled()))
                .filter(u -> criteria.getEmailVerified() == null || Objects.equals(criteria.getEmailVerified(), u.getEmailVerified()))
                .filter(u -> {
                    if (!StringUtils.hasText(criteria.getKeyword())) return true;
                    String kw = criteria.getKeyword().toLowerCase();
                    return (u.getEmail() != null && u.getEmail().toLowerCase().contains(kw))
                            || (u.getUsername() != null && u.getUsername().toLowerCase().contains(kw))
                            || ((u.getFirstName() + " " + u.getLastName()).toLowerCase().contains(kw));
                })
                .toList();
        return new PageImpl<>(filtered, pageable, filtered.size());
    }

    private AdminAccountDTO findByEmail(String email) {
        String token = adminToken();
        List<Map<String, Object>> users = webClient.get()
                .uri(builder -> builder
                        .path(String.format("/admin/realms/%s/users", keycloakConfig.getRealm()))
                        .queryParam("email", email)
                        .build())
                .header(HttpHeaders.AUTHORIZATION, KeycloakConstant.BEAR + token)
                .retrieve()
                .bodyToMono(new ParameterizedTypeReference<List<Map<String, Object>>>() {
                })
                .blockOptional()
                .orElse(Collections.emptyList());
        if (users.isEmpty()) {
            return null;
        }
        Map<String, Object> u = users.get(0);
        return mapToDto(u, fetchRoles((String) u.get("id"), token));
    }

    private Map<String, Object> buildUpdateBody(UpdateAdminAccountCommandDTO command) {
        var map = new java.util.HashMap<String, Object>();
        if (StringUtils.hasText(command.getEmail())) {
            map.put(KeycloakConstant.EMAIL, command.getEmail());
        }
        if (StringUtils.hasText(command.getFirstName())) {
            map.put(KeycloakConstant.FIRST_NAME, command.getFirstName());
        }
        if (StringUtils.hasText(command.getLastName())) {
            map.put(KeycloakConstant.LAST_NAME, command.getLastName());
        }
        return map;
    }

    private Set<String> fetchRoles(String userId, String token) {
        List<Map<String, Object>> roles = webClient.get()
                .uri(String.format(KeycloakConstant.USER_ROLE_MAPPING_REALM_PATH, keycloakConfig.getAuthServerUrl(), keycloakConfig.getRealm(), userId))
                .header(HttpHeaders.AUTHORIZATION, KeycloakConstant.BEAR + token)
                .retrieve()
                .bodyToMono(new ParameterizedTypeReference<List<Map<String, Object>>>() {
                })
                .blockOptional()
                .orElse(Collections.emptyList());
        return roles.stream()
                .map(r -> (String) r.get("name"))
                .filter(Objects::nonNull)
                .collect(Collectors.toSet());
    }

    private AdminAccountDTO mapToDto(Map<String, Object> map, Set<String> roles) {
        if (map == null) return null;
        return AdminAccountDTO.builder()
                .id((String) map.get("id"))
                .username((String) map.get("username"))
                .email((String) map.get("email"))
                .firstName((String) map.get("firstName"))
                .lastName((String) map.get("lastName"))
                .enabled((Boolean) map.get("enabled"))
                .emailVerified((Boolean) map.get("emailVerified"))
                .createdDate(map.containsKey("createdTimestamp") ? Instant.ofEpochMilli(((Number) map.get("createdTimestamp")).longValue()) : null)
                .roles(roles)
                .build();
    }

    private String adminToken() {
        return TokenUtil.getAdminAccessToken(keycloakConfig, webClient).getAccessToken();
    }
}
