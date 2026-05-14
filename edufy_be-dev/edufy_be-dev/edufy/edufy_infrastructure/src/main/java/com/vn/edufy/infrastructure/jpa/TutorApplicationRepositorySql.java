package com.vn.edufy.infrastructure.jpa;

import com.vn.edufy.infrastructure.entity.TutorApplicationSql;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface TutorApplicationRepositorySql extends JpaRepository<TutorApplicationSql, String> {
    @Query("""
              SELECT t FROM TutorApplicationSql t
              WHERE LOCATE('@', t.email) > 0
                AND LOWER(SUBSTRING(t.email, 1, LOCATE('@', t.email) - 1)) = LOWER(:username)
                AND t.status <> 'REJECTED'
            """)
    Optional<TutorApplicationSql> findNonRejectByUsername(String username);

    @Query("""
        SELECT t
        FROM TutorApplicationSql t
        WHERE t.tutorId = :tutorId
          AND t.status = com.vn.edufy.common.enums.tutor.ApplicationStatus.APPROVED
        ORDER BY t.submittedAt DESC
    """)
    Optional<TutorApplicationSql> findLatestApprovedByTutorId(@Param("tutorId") String tutorId);
    Optional<TutorApplicationSql> findNonRejectByPhone(String phone);

    @Query("""
              SELECT t FROM TutorApplicationSql t
              WHERE LOCATE('@', t.email) > 0
                AND LOWER(SUBSTRING(t.email, 1, LOCATE('@', t.email) - 1)) = LOWER(:username)
                AND t.status = 'REJECTED'
            """)
    Optional<TutorApplicationSql> findRejectedByUsername(String username);

    @Query("SELECT t FROM TutorApplicationSql t WHERE t.phone = :phone AND t.status = 'REJECTED'")
    Optional<TutorApplicationSql> findRejectedByPhone(String phone);
}
