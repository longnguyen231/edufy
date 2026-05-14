package com.vn.edufy.business.service;

import com.vn.edufy.business.dto.adminaccount.*;
import com.vn.edufy.business.dto.adminaccount.CreateAdminAccountCommandDTO;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.util.Set;

public interface AdminAccountService {
    AdminAccountDTO createAdmin(CreateAdminAccountCommandDTO command);
    AdminAccountDTO updateAdmin(UpdateAdminAccountCommandDTO command);
    void setEnabled(String id, boolean enabled);
    void verifyEmail(String id);
    void assignRoles(String id, Set<String> roles);
    AdminAccountDTO getById(String id);
    Page<AdminAccountDTO> search(AdminAccountSearchCriteriaDTO criteria, Pageable pageable);
    AdminAccountMetricsDTO metrics(AdminAccountSearchCriteriaDTO criteria);
}
