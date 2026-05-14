package com.vn.edufy.business.repository;

import com.vn.edufy.business.dto.auth.AuthorizationCodeDTO;
import com.vn.edufy.business.dto.auth.CredentialDTO;
import com.vn.edufy.business.dto.auth.LogoutDTO;
import com.vn.edufy.business.dto.auth.RegisterDTO;
import com.vn.edufy.business.dto.token.RefreshTokenDTO;
import com.vn.edufy.business.dto.token.TokenDTO;

public interface AuthRepository {
    String registerUser(RegisterDTO dto, boolean isEmailVerified);
    default String registerUser(RegisterDTO dto) {
        return registerUser(dto,false);
    }
    TokenDTO getToken(AuthorizationCodeDTO authorizationCode);
    TokenDTO getToken(CredentialDTO passwordDTO);
    TokenDTO refreshToken(RefreshTokenDTO refreshToken);
    void markEmailVerified(String userId);
    void logout(LogoutDTO logoutDTO);
    void resetPassword(String userId, String newPassword);
    void assignClientRoleToUser(String userId, String roleName);
    void assignRealmRoleToUser(String userId, String roleName);
}
