package com.vn.edufy.infrastructure.util;

import lombok.AccessLevel;
import lombok.NoArgsConstructor;
import org.keycloak.admin.client.Keycloak;
import org.keycloak.admin.client.resource.RealmResource;
import org.keycloak.representations.idm.ClientRepresentation;

import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@NoArgsConstructor(access = AccessLevel.PRIVATE)
public final class KeycloakClientUtil {
    private static final Map<String, String> CLIENT_UUID_CACHE = new ConcurrentHashMap<>();
    public static String getClientUuid(Keycloak keycloak, String realmName, String clientId) {
        String cacheKey = realmName + ":" + clientId;
        return CLIENT_UUID_CACHE.computeIfAbsent(cacheKey, key -> {
            RealmResource realm = keycloak.realm(realmName);
            List<ClientRepresentation> clients = realm.clients().findByClientId(clientId);
            if (clients == null || clients.isEmpty()) {
                throw new IllegalStateException("Không tìm thấy clientId = " + clientId + " trong realm " + realmName);
            }
            return clients.get(0).getId();
        });
    }
}
