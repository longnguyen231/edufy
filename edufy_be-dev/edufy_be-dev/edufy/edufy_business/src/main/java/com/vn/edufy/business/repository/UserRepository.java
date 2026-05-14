package com.vn.edufy.business.repository;


import java.util.Optional;
import java.util.Collection;
import java.util.List;

public interface UserRepository<T> {
    T save(T student);
    T getUserByUsername(String username);
    T getUserByAccountId(String accountId);
    Optional<T> getUserById(String id);
    List<T> getUsersByIds(Collection<String> ids);
    Optional<T> getUserByPhone(String phone);
    Optional<T> getVerifiedUserById(String id);
}
