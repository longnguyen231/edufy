package com.vn.edufy.infrastructure.jpa;

import com.vn.edufy.infrastructure.entity.CertificateSql;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface CertificateRepositorySql extends JpaRepository<CertificateSql, String> {
    @Query("SELECT c FROM CertificateSql c WHERE c.tutorId = :tutorId AND c.isDeleted = false")
    List<CertificateSql> findByTutorIdAndIsDeletedFalse(@Param("tutorId") String tutorId);
}
