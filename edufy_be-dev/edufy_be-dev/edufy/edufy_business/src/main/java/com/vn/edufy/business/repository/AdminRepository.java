package com.vn.edufy.business.repository;

import com.vn.edufy.business.domain.Admin;

import java.util.List;
import java.util.Set;

public interface AdminRepository {
    List<Admin> getAdminSqlByIds(Set<String> ids);
    List<Admin> findByRoles(List<String> roles);
}
