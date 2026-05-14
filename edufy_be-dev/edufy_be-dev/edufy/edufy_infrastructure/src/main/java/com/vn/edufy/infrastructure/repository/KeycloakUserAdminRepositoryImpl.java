package com.vn.edufy.infrastructure.repository;

import com.vn.edufy.business.dto.user.UserAdminDTO;
import com.vn.edufy.business.dto.user.UserAdminSearchDTO;
import com.vn.edufy.business.repository.KeycloakUserAdminRepository;
import com.vn.edufy.infrastructure.config.KeycloakConfig;
import com.vn.edufy.infrastructure.util.KeycloakClientUtil;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.keycloak.admin.client.Keycloak;
import org.keycloak.admin.client.resource.RealmResource;
import org.keycloak.admin.client.resource.UserResource;
import org.keycloak.representations.idm.CredentialRepresentation;
import org.keycloak.representations.idm.RoleRepresentation;
import org.keycloak.representations.idm.UserRepresentation;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
@RequiredArgsConstructor
@Slf4j
public class KeycloakUserAdminRepositoryImpl implements KeycloakUserAdminRepository {
    private final Keycloak keycloak;
    private final KeycloakConfig keycloakConfig;

    private RealmResource realm() {
        return keycloak.realm(keycloakConfig.getRealm());
    }

    @Override
    public Page<UserAdminDTO> findUsers(UserAdminSearchDTO criteria) {
        var filter  = criteria.getFilter();
        String keyword = filter != null ? filter.getKeyword() : null;
        Boolean enabled = filter != null ? filter.getEnabled() : null;
        String roleFilter = filter != null ? filter.getRole() : null;
        Pageable pageable = criteria.toPageable();
        int page  = pageable.getPageNumber();
        int size  = pageable.getPageSize();
        int first = page * size;
        List<UserRepresentation> usersRaw;
        if (roleFilter != null && !roleFilter.isBlank()) {
            String clientUuid = KeycloakClientUtil.getClientUuid(
                    keycloak,
                    keycloakConfig.getRealm(),
                    keycloakConfig.getClientId()
            );
            usersRaw = realm()
                    .clients()
                    .get(clientUuid)
                    .roles()
                    .get(roleFilter)
                    .getUserMembers(0, Integer.MAX_VALUE);
        } else {
            usersRaw = (keyword != null && !keyword.isBlank())
                    ? realm().users().search(keyword, 0, Integer.MAX_VALUE)
                    : realm().users().list(0, Integer.MAX_VALUE);
        }
        if (keyword != null && !keyword.isBlank() && (roleFilter != null && !roleFilter.isBlank())) {
            String kw = keyword.toLowerCase();
            usersRaw = usersRaw.stream()
                    .filter(u ->
                            (u.getUsername() != null && u.getUsername().toLowerCase().contains(kw)) ||
                                    (u.getEmail() != null && u.getEmail().toLowerCase().contains(kw)) ||
                                    (u.getFirstName() != null && u.getFirstName().toLowerCase().contains(kw)) ||
                                    (u.getLastName() != null && u.getLastName().toLowerCase().contains(kw))
                    )
                    .toList();
        }
        List<UserAdminDTO> allContent = usersRaw.stream()
                .map(this::toDto)
                .filter(dto -> enabled == null || dto.isEnabled() == enabled)
                .filter(dto -> dto.getRealmRoles() == null
                        || dto.getRealmRoles().stream()
                        .noneMatch(role -> role.equals(keycloakConfig.getAdminRoleName())))
                .toList();

        long total = allContent.size();
        int fromIndex = Math.min(first, (int) total);
        int toIndex   = Math.min(first + size, (int) total);
        List<UserAdminDTO> content = allContent.subList(fromIndex, toIndex);
        return new PageImpl<>(content, pageable, total);
    }


    @Override
    public Page<UserAdminDTO> findUsersForAccount(UserAdminSearchDTO criteria) {
        var filter  = criteria.getFilter();
        String keyword = filter != null ? filter.getKeyword() : null;
        Boolean enabled = filter != null ? filter.getEnabled() : null;
        String roleFilter = filter != null ? filter.getRole() : null;

        Pageable pageable = criteria.toPageable();
        int page  = pageable.getPageNumber();
        int size  = pageable.getPageSize();
        int first = page * size;

        List<UserRepresentation> usersRaw;

        if (roleFilter != null && !roleFilter.isBlank()) {
            String clientUuid = KeycloakClientUtil.getClientUuid(
                    keycloak,
                    keycloakConfig.getRealm(),
                    keycloakConfig.getClientId()
            );

            usersRaw = realm()
                    .clients()
                    .get(clientUuid)
                    .roles()
                    .get(roleFilter)
                    .getUserMembers(0, Integer.MAX_VALUE);
            if (keyword != null && !keyword.isBlank()) {
                String kw = keyword.toLowerCase();
                usersRaw = usersRaw.stream()
                        .filter(u ->
                                (u.getUsername() != null && u.getUsername().toLowerCase().contains(kw)) ||
                                        (u.getEmail() != null && u.getEmail().toLowerCase().contains(kw)) ||
                                        (u.getFirstName() != null && u.getFirstName().toLowerCase().contains(kw)) ||
                                        (u.getLastName() != null && u.getLastName().toLowerCase().contains(kw))
                        )
                        .toList();
            }
        } else {
            if (keyword != null && !keyword.isBlank()) {
                usersRaw = realm().users().search(keyword, 0, Integer.MAX_VALUE);
            } else {
                usersRaw = realm().users().list(0, Integer.MAX_VALUE);
            }
        }
        List<UserAdminDTO> allContent = usersRaw.stream()
                .map(this::toDto)
                .filter(dto -> enabled == null || dto.isEnabled() == enabled)
                .filter(dto -> dto.getRealmRoles() == null
                        || dto.getRealmRoles().stream()
                        .noneMatch(role ->
                                role.equalsIgnoreCase("admin")
                                        || role.equalsIgnoreCase("account")
                        )
                )
                .toList();

        long total = allContent.size();
        int fromIndex = Math.min(first, (int) total);
        int toIndex   = Math.min(first + size, (int) total);
        List<UserAdminDTO> content = allContent.subList(fromIndex, toIndex);

        return new PageImpl<>(content, pageable, total);
    }



    private UserAdminDTO toDto(UserRepresentation u) {
        UserAdminDTO dto = new UserAdminDTO();
        dto.setId(u.getId());
        dto.setUsername(u.getUsername());
        dto.setEmail(u.getEmail());
        dto.setFirstName(u.getFirstName());
        dto.setLastName(u.getLastName());
        dto.setEnabled(Boolean.TRUE.equals(u.isEnabled()));
        String clientUuid = KeycloakClientUtil.getClientUuid(
                keycloak,
                keycloakConfig.getRealm(),
                keycloakConfig.getClientId()
        );
        List<RoleRepresentation> clientRoles = realm()
                .users()
                .get(u.getId())
                .roles()
                .clientLevel(clientUuid)
                .listAll();
        List<String> roleNames = clientRoles.stream()
                .map(RoleRepresentation::getName)
                .toList();
        dto.setRealmRoles(roleNames);
        return dto;
    }

    @Override
    public void enableUser(String userId) {
        UserResource userResource = realm().users().get(userId);
        UserRepresentation rep = userResource.toRepresentation();
        rep.setEnabled(true);
        userResource.update(rep);
    }

    @Override
    public void disableUser(String userId) {
        UserResource userResource = realm().users().get(userId);
        UserRepresentation rep = userResource.toRepresentation();
        rep.setEnabled(false);
        userResource.update(rep);
    }

    @Override
    public void resetPassword(String userId, String newPassword) {
        CredentialRepresentation cred = new CredentialRepresentation();
        cred.setType(CredentialRepresentation.PASSWORD);
        cred.setValue(newPassword);
        cred.setTemporary(false);
        realm().users().get(userId).resetPassword(cred);
    }

    @Override
    public UserAdminDTO getUserDetail(String userId) {
        UserResource userResource = realm().users().get(userId);
        UserRepresentation u = userResource.toRepresentation();
        return toDto(u);
    }
}
