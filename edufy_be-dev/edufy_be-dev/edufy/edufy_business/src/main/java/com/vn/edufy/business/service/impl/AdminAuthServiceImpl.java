package com.vn.edufy.business.service.impl;

import com.vn.common_core.exception.BusinessException;
import com.vn.edufy.business.domain.Admin;
import com.vn.edufy.business.dto.auth.ChangePasswordDTO;
import com.vn.edufy.business.dto.auth.RegisterDTO;
import com.vn.edufy.business.dto.auth.ResetPasswordDTO;
import com.vn.edufy.business.mapper.AdminMapper;
import com.vn.edufy.business.repository.AuthRepository;
import com.vn.edufy.business.repository.UserRepository;
import com.vn.edufy.business.service.AuthStrategyService;
import com.vn.edufy.common.enums.role.Role;
import com.vn.edufy.common.util.EmailUtil;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

@Slf4j
@Service
@RequiredArgsConstructor
public class AdminAuthServiceImpl implements AuthStrategyService {
    private final UserRepository<Admin> adminRepository;
    private final AuthRepository authRepository;
    private final AdminMapper adminMapper;

    @Override
    public void registerUser(RegisterDTO registerdto) {
        String email = registerdto.getEmail();
        String username = EmailUtil.getUsernameFromEmail(email);
        String accountId = authRepository.registerUser(registerdto);
        Admin admin = adminMapper.to(registerdto);
        admin.setAccountId(accountId);
        admin.setUsername(username);
        adminRepository.save(admin);
        authRepository.assignRealmRoleToUser(accountId, Role.MANAGE_USERS.getRoleName());
    }

    @Override
    public void resetPassword(ResetPasswordDTO resetPasswordDTO) {
        var user = adminRepository.getUserByUsername(EmailUtil
                .getUsernameFromEmail(resetPasswordDTO.getEmail()));
        if (user == null) {
            throw new BusinessException(HttpStatus.NOT_FOUND.value(), "Admin not found",
                    HttpStatus.NOT_FOUND);
        }
        authRepository.resetPassword(user.getAccountId(), resetPasswordDTO.getPassword());
    }

    @Override
    public void changePassword(ChangePasswordDTO changePassword) {

    }
}
