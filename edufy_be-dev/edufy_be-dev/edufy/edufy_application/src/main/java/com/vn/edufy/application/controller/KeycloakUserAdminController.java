package com.vn.edufy.application.controller;

import com.vn.common_core.response.BaseResponse;
import com.vn.edufy.application.dto.request.auth.ResetPasswordUserRequestDTO;
import com.vn.edufy.business.dto.user.UserAdminDTO;
import com.vn.edufy.business.dto.user.UserAdminSearchDTO;
import com.vn.edufy.business.service.KeycloakUserAdminService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/v1/admin/users")
@RequiredArgsConstructor
@PreAuthorize("hasRole('ADMIN') or hasRole('ACCOUNT')")
public class KeycloakUserAdminController {

    private final KeycloakUserAdminService keycloakUserAdminService;

    @GetMapping
    @PreAuthorize("hasRole('ADMIN')")
    public BaseResponse<List<UserAdminDTO>> findUsers(@ModelAttribute UserAdminSearchDTO criteria) {
        return BaseResponse.success(keycloakUserAdminService.findUsers(criteria));
    }

    @GetMapping("account")
    @PreAuthorize("hasRole('ACCOUNT')")
    public BaseResponse<List<UserAdminDTO>> findUsersForAccount(@ModelAttribute UserAdminSearchDTO criteria) {
        return BaseResponse.success(keycloakUserAdminService.findUsersForAccount(criteria));
    }

    @PostMapping("/{userId}/enable")
    @PreAuthorize("hasRole('ADMIN') or hasRole('ACCOUNT')")
    public BaseResponse<Void> enableUser(@PathVariable String userId) {
        keycloakUserAdminService.enableUser(userId);
        return BaseResponse.success();
    }

    @PostMapping("/{userId}/disable")
    @PreAuthorize("hasRole('ADMIN') or hasRole('ACCOUNT')")
    public BaseResponse<Void> disableUser(@PathVariable String userId) {
        keycloakUserAdminService.disableUser(userId);
        return BaseResponse.success();
    }

    @PostMapping("/{userId}/reset")
    @PreAuthorize("hasRole('ADMIN') or hasRole('ACCOUNT')")
    public BaseResponse<Void> resetUser(@PathVariable String userId, @RequestBody ResetPasswordUserRequestDTO resetPasswordUserRequestDTO) {
        keycloakUserAdminService.resetPassword(userId, resetPasswordUserRequestDTO.getNewPassword());
        return BaseResponse.success();
    }

    @GetMapping("/{userId}")
    @PreAuthorize("hasRole('ADMIN') or hasRole('ACCOUNT')")
    public BaseResponse<UserAdminDTO> getUser(@PathVariable String userId) {
        return BaseResponse.success(keycloakUserAdminService.getUserDetail(userId));
    }
}
