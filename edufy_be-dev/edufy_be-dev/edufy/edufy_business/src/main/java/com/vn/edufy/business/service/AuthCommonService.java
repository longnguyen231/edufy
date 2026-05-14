package com.vn.edufy.business.service;

import com.vn.edufy.business.dto.auth.AuthorizationCodeDTO;
import com.vn.edufy.business.dto.auth.LogoutDTO;
import com.vn.edufy.business.dto.token.RefreshTokenDTO;
import com.vn.edufy.business.dto.token.TokenDTO;

public interface AuthCommonService {
    TokenDTO refreshToken(RefreshTokenDTO refreshToken);
    TokenDTO getToken(AuthorizationCodeDTO authorizationCode);
    void logout(LogoutDTO logoutDTO);
}
