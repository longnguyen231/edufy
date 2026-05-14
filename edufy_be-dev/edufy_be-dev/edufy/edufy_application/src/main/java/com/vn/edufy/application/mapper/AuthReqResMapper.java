package com.vn.edufy.application.mapper;

import com.vn.edufy.application.dto.request.auth.*;
import com.vn.edufy.application.dto.response.token.RefreshTokenRequestDTO;
import com.vn.edufy.application.dto.response.token.TokenResponseDTO;
import com.vn.edufy.business.dto.auth.*;
import com.vn.edufy.business.dto.token.RefreshTokenDTO;
import com.vn.edufy.business.dto.token.TokenDTO;
import org.mapstruct.Mapper;

@Mapper(componentModel = "spring")
public interface AuthReqResMapper {
    RegisterDTO toRegister(RegisterRequestDTO registerRequestDTO);
    AuthorizationCodeDTO toAuthorizationCode(AuthorizationCodeRequestDTO authorizationCodeRequestDTO);
    TokenResponseDTO fromResponseToken(TokenDTO tokenDTO);
    RefreshTokenDTO toRefreshToken(RefreshTokenRequestDTO refreshTokenDTO);
    LogoutDTO toLogout(LogoutRequestDTO logoutRequestDTO);
    ResetPasswordDTO toResetPassword(ResetPasswordRequestDTO resetPasswordRequestDTO);
    ChangePasswordDTO toChangePassword(ChangePasswordRequestDTO changePasswordRequestDTO);
}
