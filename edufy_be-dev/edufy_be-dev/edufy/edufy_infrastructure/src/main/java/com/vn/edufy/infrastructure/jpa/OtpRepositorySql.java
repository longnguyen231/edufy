package com.vn.edufy.infrastructure.jpa;

import com.vn.edufy.common.enums.otp.MailType;
import com.vn.edufy.infrastructure.entity.OtpSql;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface OtpRepositorySql extends JpaRepository<OtpSql, String> {

    Optional<OtpSql> findByEmailAndCodeAndTypeAndIsDeletedFalse(String email, String otpCode, MailType type);

    @Modifying
    @Query("""
    UPDATE OtpSql o
    SET o.isUsed = true
    WHERE o.email = :email
      AND o.isUsed = false
      AND o.type = :type
""")
    void markUsedByEmailAndType(
            @Param("email") String email,
            @Param("type") MailType type
    );
}
