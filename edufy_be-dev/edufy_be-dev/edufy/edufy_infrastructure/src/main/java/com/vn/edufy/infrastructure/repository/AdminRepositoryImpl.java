package com.vn.edufy.infrastructure.repository;

import com.vn.edufy.business.domain.Admin;
import com.vn.edufy.business.repository.AdminRepository;
import com.vn.edufy.business.repository.UserRepository;
import com.vn.edufy.infrastructure.jpa.AdminRepositorySql;
import com.vn.edufy.infrastructure.mapper.AdminSqlMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Repository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.Set;

@Repository
@RequiredArgsConstructor
@Slf4j
public class AdminRepositoryImpl implements UserRepository<Admin>, AdminRepository {
    private final AdminSqlMapper adminSqlMapper;
    private final AdminRepositorySql adminRepositorySql;

    @Override
    public Admin save(Admin student) {
        var adminSql =  adminRepositorySql.save(adminSqlMapper.to(student));
        return adminSqlMapper.from(adminSql);
    }

    @Override
    public Admin getUserByUsername(String username) {
        return adminSqlMapper.from(adminRepositorySql.findAdminSqlByUsername(username));
    }

    @Override
    public Admin getUserByAccountId(String accountId) {
        return adminSqlMapper.from(adminRepositorySql.findAdminSqlByAccountId(accountId));
    }

    @Override
    public Optional<Admin> getUserById(String id) {
        return adminRepositorySql.findById(id).map(adminSqlMapper::from);
    }

    @Override
    public List<Admin> getUsersByIds(Collection<String> ids) {
        if (ids == null || ids.isEmpty()) {
            return List.of();
        }
        return adminRepositorySql.findAllById(ids).stream().map(adminSqlMapper::from).toList();
    }

    @Override
    public Optional<Admin> getUserByPhone(String phone) {
        return Optional.empty();
    }

    @Override
    public Optional<Admin> getVerifiedUserById(String id) {
        return Optional.empty();
    }

    @Override
    public List<Admin> getAdminSqlByIds(Set<String> ids) {
        return adminRepositorySql.findAdminSqlByIds(ids)
                .stream().map(adminSqlMapper::from).toList();
    }

    @Override
    public List<Admin> findByRoles(List<String> roles) {
        return adminRepositorySql.findByRoles(roles)
                .stream().map(adminSqlMapper::from).toList();
    }
}
