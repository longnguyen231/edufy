package com.vn.edufy.business.service.impl;

import com.vn.common_core.exception.BusinessException;
import com.vn.edufy.business.dto.adminaccount.*;
import com.vn.edufy.business.dto.adminaccount.AdminAccountMetricsDTO;
import com.vn.edufy.business.port.KeycloakAdminPort;
import com.vn.edufy.business.service.AdminAccountService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import java.util.Set;

@Service
@RequiredArgsConstructor
public class AdminAccountServiceImpl implements AdminAccountService {

    private final KeycloakAdminPort keycloakAdminPort;

    @Override
    public AdminAccountDTO createAdmin(CreateAdminAccountCommandDTO command) {
        return keycloakAdminPort.createAdmin(command);
    }

    @Override
    public AdminAccountDTO updateAdmin(UpdateAdminAccountCommandDTO command) {
        return keycloakAdminPort.updateAdmin(command);
    }

    @Override
    public void setEnabled(String id, boolean enabled) {
        keycloakAdminPort.setEnabled(id, enabled);
    }

    @Override
    public void verifyEmail(String id) {
        keycloakAdminPort.verifyEmail(id);
    }

    @Override
    public void assignRoles(String id, Set<String> roles) {
        keycloakAdminPort.assignRoles(id, roles);
    }

    @Override
    public AdminAccountDTO getById(String id) {
        AdminAccountDTO dto = keycloakAdminPort.getById(id);
        if (dto == null) {
            throw new BusinessException(HttpStatus.NOT_FOUND.value(), "Admin not found", HttpStatus.NOT_FOUND);
        }
        return dto;
    }

    @Override
    public Page<AdminAccountDTO> search(AdminAccountSearchCriteriaDTO criteria, Pageable pageable) {
        return keycloakAdminPort.search(criteria, pageable);
    }

    @Override
    public AdminAccountMetricsDTO metrics(AdminAccountSearchCriteriaDTO criteria) {
        Page<AdminAccountDTO> page = keycloakAdminPort.search(criteria, Pageable.unpaged());
        long total = page.getTotalElements();
        long active = page.stream().filter(a -> Boolean.TRUE.equals(a.getEnabled())).count();
        long inactive = page.stream().filter(a -> Boolean.FALSE.equals(a.getEnabled())).count();
        long verified = page.stream().filter(a -> Boolean.TRUE.equals(a.getEmailVerified())).count();
        return AdminAccountMetricsDTO.builder()
                .total(total)
                .active(active)
                .inactive(inactive)
                .verified(verified)
                .build();
    }
}
