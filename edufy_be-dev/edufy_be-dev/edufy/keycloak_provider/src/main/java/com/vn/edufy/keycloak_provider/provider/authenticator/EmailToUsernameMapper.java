package com.vn.edufy.keycloak_provider.provider.authenticator;

import org.keycloak.broker.provider.AbstractIdentityProviderMapper;
import org.keycloak.broker.provider.BrokeredIdentityContext;
import org.keycloak.models.IdentityProviderMapperModel;
import org.keycloak.models.KeycloakSession;
import org.keycloak.models.RealmModel;
import org.keycloak.models.UserModel;
import org.keycloak.provider.ProviderConfigProperty;

import java.util.Collections;
import java.util.List;

/**
 * Custom Keycloak mapper:
 * - When user logs in with Google (or other IdP)
 * - It takes the email (e.g. john@gmail.com)
 * - And sets username = "john"
 */
public class EmailToUsernameMapper extends AbstractIdentityProviderMapper {

    public static final String PROVIDER_ID = "email-to-username-mapper";

    @Override
    public void importNewUser(KeycloakSession session, RealmModel realm, UserModel user,
                              IdentityProviderMapperModel mapperModel, BrokeredIdentityContext context) {
        setUsername(user, context);
    }

    @Override
    public void updateBrokeredUser(KeycloakSession session, RealmModel realm, UserModel user,
                                   IdentityProviderMapperModel mapperModel, BrokeredIdentityContext context) {
        setUsername(user, context);
    }

    private void setUsername(UserModel user, BrokeredIdentityContext context) {
        String email = context.getEmail();
        if (email != null && email.contains("@")) {
            String username = email.substring(0, email.indexOf("@"));
            user.setUsername(username);
        }
    }

    @Override
    public String getDisplayCategory() {
        return "User Attribute";
    }

    @Override
    public String getDisplayType() {
        return "Email → Username Mapper";
    }

    @Override
    public String getHelpText() {
        return "Removes domain part of email for username (e.g., john@gmail.com → john)";
    }

    @Override
    public List<ProviderConfigProperty> getConfigProperties() {
        return Collections.emptyList();
    }

    @Override
    public String getId() {
        return PROVIDER_ID;
    }

    @Override
    public String[] getCompatibleProviders() {
        return new String[] { "*" };
    }
}
