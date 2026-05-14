package com.vn.edufy.infrastructure.jpa;

import com.vn.edufy.common.enums.support.SupportStatus;
import com.vn.edufy.infrastructure.entity.SupportRequestSql;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.Optional;

public interface SupportRequestRepositorySql extends JpaRepository<SupportRequestSql, String>, JpaSpecificationExecutor<SupportRequestSql> {
    @Query("SELECT s FROM SupportRequestSql s WHERE s.id = :id AND s.isDeleted = FALSE")
    Optional<SupportRequestSql> findSupportById(@Param("id") String id);
    @Query("""
        SELECT COUNT(s) > 0
        FROM SupportRequestSql s
        WHERE (s.email = :email OR s.phone = :phone)
        AND s.createdDate BETWEEN :startOfDay AND :endOfDay
        AND s.status = :status
   \s""")
    boolean existsByEmailInDay(
            @Param("email") String email,
            @Param("startOfDay") Instant startOfDay,
            @Param("endOfDay") Instant endOfDay,
            @Param("status") SupportStatus status,
            @Param("phone")  String phone
    );
}
