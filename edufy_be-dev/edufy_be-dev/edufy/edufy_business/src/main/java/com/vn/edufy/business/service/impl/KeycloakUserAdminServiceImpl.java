package com.vn.edufy.business.service.impl;

import com.vn.edufy.business.dto.user.UserAdminDTO;
import com.vn.edufy.business.dto.user.UserAdminSearchDTO;
import com.vn.edufy.business.repository.KeycloakUserAdminRepository;
import com.vn.edufy.business.service.KeycloakUserAdminService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;


@Service
@RequiredArgsConstructor
@Slf4j
public class KeycloakUserAdminServiceImpl implements KeycloakUserAdminService {
    private final KeycloakUserAdminRepository keycloakUserAdminRepository;

    @Override
    @Transactional(readOnly = true)
    public Page<UserAdminDTO> findUsers(UserAdminSearchDTO criteria) {
        return keycloakUserAdminRepository.findUsers(criteria);
    }

    @Override
    public void enableUser(String userId) {
        keycloakUserAdminRepository.enableUser(userId);
    }

    @Override
    public void disableUser(String userId) {
        keycloakUserAdminRepository.disableUser(userId);
    }

    @Override
    public void resetPassword(String userId, String newPassword) {
        keycloakUserAdminRepository.resetPassword(userId, newPassword);
    }

    @Override
    public UserAdminDTO getUserDetail(String userId) {
        return keycloakUserAdminRepository.getUserDetail(userId);
    }

    @Override
    public Page<UserAdminDTO> findUsersForAccount(UserAdminSearchDTO criteria) {
        return keycloakUserAdminRepository.findUsersForAccount(criteria);
    }
}
