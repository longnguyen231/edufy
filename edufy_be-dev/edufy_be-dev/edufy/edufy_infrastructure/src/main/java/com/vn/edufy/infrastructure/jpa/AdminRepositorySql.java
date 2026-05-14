package com.vn.edufy.infrastructure.jpa;

import com.vn.edufy.infrastructure.entity.AdminSql;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Set;

public interface AdminRepositorySql extends JpaRepository<AdminSql, String> {
    AdminSql findAdminSqlByUsername(String username);

    AdminSql findAdminSqlByAccountId(String accountId);

    @Query("SELECT a FROM AdminSql a WHERE a.id IN :ids")
    List<AdminSql> findAdminSqlByIds(@Param("ids")Set<String> ids);

    @Query("SELECT a FROM AdminSql a WHERE a.role IN :roles")
    List<AdminSql> findByRoles(@Param("roles") List<String> roles);

}
