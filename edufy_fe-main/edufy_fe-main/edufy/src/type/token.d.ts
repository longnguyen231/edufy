export interface TokenPayload {
    exp: number;
    iat: number;
    sub: string;
    name: string;
    email: string;
    preferred_username: string;
    given_name?: string;
    family_name?: string;
    realm_access?: {
      roles: string[];
    };
    resource_access?: {
      [client: string]: {
        roles: string[];
      };
    };
    scope?: string;
  }


  export interface TokenResponse {
    accessToken: string;
    refreshToken: string; 
  }