package com.vn.edufy.business.repository;

import com.vn.edufy.business.dto.user.UserAdminDTO;
import com.vn.edufy.business.dto.user.UserAdminSearchDTO;
import org.springframework.data.domain.Page;


public interface KeycloakUserAdminRepository {
    Page<UserAdminDTO> findUsers(UserAdminSearchDTO criteria);
    void enableUser(String userId);
    void disableUser(String userId);
    void resetPassword(String userId, String newPassword);
    UserAdminDTO getUserDetail(String userId);
    Page<UserAdminDTO> findUsersForAccount(UserAdminSearchDTO criteria);
}
