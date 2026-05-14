package com.vn.edufy.application.controller;

import com.vn.common_core.response.BaseResponse;
import com.vn.edufy.application.dto.request.auth.*;
import com.vn.edufy.application.dto.response.token.RefreshTokenRequestDTO;
import com.vn.edufy.application.dto.response.token.TokenResponseDTO;
import com.vn.edufy.application.mapper.AuthReqResMapper;
import com.vn.edufy.application.validation.group.StudentRegistrationGroup;
import com.vn.edufy.application.validation.group.TutorRegistrationGroup;
import com.vn.edufy.business.service.AuthCommonService;
import com.vn.edufy.business.service.AuthStrategyService;
import jakarta.validation.Valid;
import jakarta.validation.groups.Default;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

@Slf4j
@RestController
@RequestMapping("/v1/auth")
@RequiredArgsConstructor
public class AuthController {

    private final AuthCommonService authCommonService;
    private final AuthStrategyService studentAuthServiceImpl;
    private final AuthStrategyService tutorAuthServiceImpl;
    private final AuthStrategyService adminAuthServiceImpl;
    private final AuthReqResMapper authReqResMapper;

    @PostMapping("/student/register")
    public BaseResponse<String> register(@RequestBody @Validated({Default.class, StudentRegistrationGroup.class}) RegisterRequestDTO registerRequestDTO) {
        studentAuthServiceImpl.registerUser(authReqResMapper.toRegister(registerRequestDTO));
        return BaseResponse.success();
    }

    @PostMapping("/tutor/register")
    public BaseResponse<String> tutorRegister(@RequestBody @Validated({Default.class, TutorRegistrationGroup.class}) RegisterRequestDTO registerRequestDTO) {
        tutorAuthServiceImpl.registerUser(authReqResMapper.toRegister(registerRequestDTO));
        return BaseResponse.success();
    }

    @PostMapping("/admin/register")
    public BaseResponse<String> adminRegister(@RequestBody @Valid RegisterRequestDTO registerRequestDTO) {
        adminAuthServiceImpl.registerUser(authReqResMapper.toRegister(registerRequestDTO));
        return BaseResponse.success();
    }

    @PostMapping("/token")
    public BaseResponse<TokenResponseDTO> getToken(@RequestBody @Valid AuthorizationCodeRequestDTO authorizationCode) {
        var result = authCommonService.getToken(authReqResMapper.toAuthorizationCode(authorizationCode));
        return BaseResponse.success(authReqResMapper.fromResponseToken(result));
    }

    @PostMapping("/refresh-token")
    public BaseResponse<TokenResponseDTO> refreshToken(@RequestBody @Valid RefreshTokenRequestDTO refreshToken) {
        var result = authCommonService.refreshToken(authReqResMapper.toRefreshToken(refreshToken));
        return BaseResponse.success(authReqResMapper.fromResponseToken(result));
    }

    @PostMapping("/logout")
    public BaseResponse<String> logout(@RequestBody @Valid LogoutRequestDTO logoutRequestDTO) {
        authCommonService.logout(authReqResMapper.toLogout(logoutRequestDTO));
        return BaseResponse.success();
    }

    @PostMapping("/student/reset-password")
    public BaseResponse<String> resetPassword(@RequestBody @Valid ResetPasswordRequestDTO resetPasswordRequestDTO) {
        studentAuthServiceImpl.resetPassword(authReqResMapper.toResetPassword(resetPasswordRequestDTO));
        return BaseResponse.success();
    }

    @PostMapping("/tutor/reset-password")
    public BaseResponse<String> resetTutorPassword(@RequestBody @Valid ResetPasswordRequestDTO resetPasswordRequestDTO) {
        tutorAuthServiceImpl.resetPassword(authReqResMapper.toResetPassword(resetPasswordRequestDTO));
        return BaseResponse.success();
    }

    @PostMapping("/student/change-password")
    public BaseResponse<String> changeStudentPassword(@RequestBody @Valid ChangePasswordRequestDTO changePasswordRequestDTO) {
        studentAuthServiceImpl.changePassword(authReqResMapper.toChangePassword(changePasswordRequestDTO));
        return BaseResponse.success();
    }

    @PostMapping("/tutor/change-password")
    public BaseResponse<String> changeTutorPassword(@RequestBody @Valid ChangePasswordRequestDTO changePasswordRequestDTO) {
        tutorAuthServiceImpl.changePassword(authReqResMapper.toChangePassword(changePasswordRequestDTO));
        return BaseResponse.success();
    }
}
