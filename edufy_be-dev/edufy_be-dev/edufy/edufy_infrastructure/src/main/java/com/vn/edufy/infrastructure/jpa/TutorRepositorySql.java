package com.vn.edufy.infrastructure.jpa;

import com.vn.edufy.infrastructure.entity.TutorSql;
import com.vn.edufy.infrastructure.projection.TutorStudentCountProjection;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import com.vn.edufy.common.enums.tutor.Status;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.Set;

public interface TutorRepositorySql extends JpaRepository<TutorSql, String>, JpaSpecificationExecutor<TutorSql> {
    @Query("SELECT t FROM TutorSql t WHERE t.username = :username AND t.isDeleted = false")
    TutorSql findTutorByUserName(String username);

    @Query("SELECT t FROM TutorSql t WHERE t.accountId = :accountId AND t.isDeleted = false")
    TutorSql findTutorByAccountId(String accountId);

    @Query("SELECT t FROM TutorSql t WHERE t.id = :id AND t.isDeleted = false")
    Optional<TutorSql> findTutorById(String id);

    @Query("SELECT t FROM TutorSql t WHERE t.id IN :ids AND t.isDeleted = false")
    List<TutorSql> findTutorsByIds(@Param("ids") Iterable<String> ids);

    @Query("SELECT CASE WHEN COUNT(t) > 0 THEN true ELSE false END FROM TutorSql t WHERE t.email = :email AND t.isDeleted = false")
    boolean isTutorExistByEmail(@Param("email") String email);

    @Query("SELECT t FROM TutorSql t WHERE t.email = :email AND t.isDeleted = false")
    Optional<TutorSql> findTutorByEmail(@Param("email") String email);

    @Query("SELECT t.username FROM TutorSql t WHERE t.isDeleted = false")
    List<String> findTutorNames();

    @Query("SELECT t FROM TutorSql t WHERE t.id IN :ids AND t.isDeleted = false")
    List<TutorSql> findTutorByIds(@Param("ids") Set<String> ids);

    @Query("SELECT t FROM TutorSql t WHERE t.id IN :ids")
    List<TutorSql> findTutorByIdsIncludingDeleted(@Param("ids") Set<String> ids);

    @Query(value = """
            SELECT ranked.tutor_id  AS tutorId,
                   ranked.student_count AS studentCount
            FROM (
                     SELECT s.tutor_id,
                            COUNT(DISTINCT o.student_id) AS student_count
                     FROM sessions s
                              JOIN order_items oi ON oi.session_id = s.id
                              JOIN orders o ON o.id = oi.order_id
                              JOIN tutors t ON t.id = s.tutor_id
                     WHERE COALESCE(s.is_deleted, 0) = 0
                       AND COALESCE(oi.is_deleted, 0) = 0
                       AND COALESCE(o.is_deleted, 0) = 0
                       AND COALESCE(t.is_deleted, 0) = 0
                       AND oi.status = 'COMPLETED'
                       AND s.status = 'COMPLETED'
                       AND o.status = ('PAID')
                     GROUP BY s.tutor_id
                     ORDER BY student_count DESC
                     LIMIT :limit
                 ) ranked
            ORDER BY ranked.student_count DESC
            """, nativeQuery = true)
    List<TutorStudentCountProjection> findTopTutorsByStudentCounts(@Param("limit") int limit);

    @Query("""
    SELECT DISTINCT t
    FROM TutorSql t
    JOIN SessionSql s ON s.tutorId = t.id
    WHERE s.status = 'COMPLETED'
      AND s.isDeleted = false
      AND s.date BETWEEN :startOfMonth AND :endOfMonth
""")
    Page<TutorSql> findTutorsWithCompletedSessionsInMonth(
            @Param("startOfMonth") LocalDate startOfMonth,
            @Param("endOfMonth") LocalDate endOfMonth,
            Pageable pageable
    );

    @Query("""
    SELECT t FROM TutorSql t\s
    WHERE t.status = :status\s
      AND t.isDeleted = FALSE
""")
    Page<TutorSql> findAllTutorsByStatus(
            @Param("status") Status status,
            Pageable pageable
    );

    @Query("SELECT t FROM TutorSql t WHERE t.phoneNumber = :phone AND t.isDeleted = false")
    Optional<TutorSql> findTutorByPhone(String phone);

    @Query("SELECT t FROM TutorSql t WHERE t.id = :id AND t.isDeleted = false AND t.isVerified = true")
    Optional<TutorSql> findVerifiedTutorById(String id);
}
