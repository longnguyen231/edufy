type KeycloakLoginOptions = {
    loginHint?: string;
    prompt?: "login" | "none" | "consent" | "select_account";
    redirectUri?: string;
    maxAge?: string;
};

export const getKeycloakLoginUrl = (options?: KeycloakLoginOptions) => {
    const authParams = new URLSearchParams({
        response_type: "code",
        client_id: process.env.NEXT_PUBLIC_KEYCLOAK_CLIENT_ID!,
        redirect_uri: options?.redirectUri ?? process.env.NEXT_PUBLIC_REDIRECT_URI!,
        scope: "openid",
    });
    if (options?.prompt) {
        authParams.set("prompt", options.prompt); 
    }
    if (options?.loginHint) {
        authParams.set("login_hint", options.loginHint);
    }
    window.location.href = `${process.env.NEXT_PUBLIC_KEYCLOAK_URL!}/realms/${process.env.NEXT_PUBLIC_KEYCLOAK_REALM!}/protocol/openid-connect/auth?${authParams}`;
};
