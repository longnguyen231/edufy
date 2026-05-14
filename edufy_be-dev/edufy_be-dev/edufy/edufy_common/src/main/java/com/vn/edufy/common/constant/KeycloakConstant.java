package com.vn.edufy.common.constant;

public class KeycloakConstant {
    public static final String USER_PATH = "%s/admin/realms/%s/users";
    public static final String USER_BY_ID_PATH = "%s/admin/realms/%s/users/%s";
    public static final String ADMIN_PATH = "%s/realms/%s/protocol/openid-connect/token";
    public static final String LOGOUT_PATH = "%s/realms/%s/protocol/openid-connect/logout";
    public static final String RESET_PASSWORD_PATH = "%s/admin/realms/%s/users/%s/reset-password";
    public static final String ADMIN_REALMS_PATH = "%s/admin/realms/%s/clients?clientId=%s";
    public static final String CLIENT_ROLES_PATH = "%s/admin/realms/%s/clients/%s/roles/%s";
    public static final String USER_ROLE_MAPPING_CLIENT_PATH = "%s/admin/realms/%s/users/%s/role-mappings/clients/%s";
    public static final String USER_ROLE_MAPPING_REALM_PATH = "%s/admin/realms/%s/users/%s/role-mappings/realm";

    public static final String USERNAME = "username";
    public static final String EMAIL = "email";
    public static final String ENABLED = "enabled";
    public static final String EMAIL_VERIFIED = "emailVerified";
    public static final String CREDENTIALS = "credentials";
    public static final String TYPE = "type";
    public static final String VALUE = "value";
    public static final String TEMPORARY = "temporary";
    public static final String PASSWORD = "password";
    public static final String CLIENT_ID = "client_id";
    public static final String GRANT_TYPE = "grant_type";
    public static final String BEAR = "Bearer ";
    public static final String FIRST_NAME =  "firstName";
    public static final String LAST_NAME = "lastName";
    public static final String CLIENT_SECRET = "client_secret";
    public static final String CODE = "code";
    public static final String REDIRECT_URI = "redirect_uri";
    public static final String REFRESH_TOKEN = "refresh_token";
}
