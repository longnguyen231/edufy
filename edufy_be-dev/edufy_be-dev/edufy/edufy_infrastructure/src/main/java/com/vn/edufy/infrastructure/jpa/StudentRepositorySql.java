package com.vn.edufy.infrastructure.jpa;

import com.vn.edufy.infrastructure.entity.StudentSql;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;
import java.util.Set;

public interface StudentRepositorySql extends JpaRepository<StudentSql, String>, JpaSpecificationExecutor<StudentSql> {
    @Query("SELECT s FROM StudentSql s WHERE s.username = :username AND s.isDeleted = false")
    StudentSql findStudentByUserName(String username);

    @Query("SELECT CASE WHEN COUNT(s) > 0 THEN true ELSE false END FROM StudentSql s WHERE s.accountId = :accountId AND s.isDeleted = false")
    boolean isStudentExist(@Param("accountId") String accountId);

    @Query("SELECT s FROM StudentSql s WHERE s.accountId = :accountId AND s.isDeleted = false")
    StudentSql findStudentByAccountId(@Param("accountId") String accountId);

    @Query("SELECT s FROM StudentSql s WHERE s.id = :id AND s.isDeleted = false")
    Optional<StudentSql> findStudentById(@Param("id") String id);

    @Query("SELECT s FROM StudentSql s WHERE s.id IN :ids AND s.isDeleted = false")
    List<StudentSql> findStudentByIds(@Param("ids") Set<String> ids);

    @Query("SELECT s FROM StudentSql s WHERE s.phone = :phone AND s.isDeleted = false")
    Optional<StudentSql> findStudentByPhone(String phone);

    @Query("SELECT s FROM StudentSql s WHERE s.id = :id AND s.isDeleted = false AND s.verified = true")
    Optional<StudentSql> findVerifiedStudentById(String id);
}
