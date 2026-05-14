package com.vn.edufy.infrastructure.jpa;

import com.vn.edufy.common.enums.session.Status;
import com.vn.edufy.infrastructure.entity.SessionSql;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import com.vn.edufy.infrastructure.projection.TutorPayrollProjection;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.Optional;
import java.util.Set;

public interface SessionRepositorySql extends JpaRepository<SessionSql, String>, JpaSpecificationExecutor<SessionSql> {
    @Query("SELECT s FROM SessionSql s WHERE s.tutorId = :tutorId AND s.isDeleted = false")
    List<SessionSql> findByTutorId(@Param("tutorId") String tutorId);

    @Query("SELECT s FROM SessionSql s WHERE s.id IN :sessionIds AND s.isDeleted = false")
    List<SessionSql> findSessionByIds(@Param("sessionIds") Set<String> sessionIds);
    @Query("SELECT s FROM SessionSql s WHERE s.id = :id AND s.isDeleted = false")
    SessionSql findSessionById(String id);
    @Query("SELECT s FROM SessionSql s WHERE s.id = :id AND s.createdBy = :createdBy AND s.isDeleted = false")
    Optional<SessionSql> findSessionByIDAndCreatedBy(@Param("id") String id, @Param("createdBy") String createdBy);
    @Query("""
    SELECT s FROM SessionSql s
    WHERE (s.status IN :statuses OR s.status IS NULL)
      AND s.isDeleted = false
      AND (
            s.date < :currentDate
         OR (s.date = :currentDate AND s.endHour <= :currentTime)
      )
""")
    List<SessionSql> findSessionByStatus(@Param("statuses") List<Status> statuses,
                                         @Param("currentDate") LocalDate currentDate,
                                         @Param("currentTime") LocalTime currentTime);
    @Query("""
    SELECT s
    FROM SessionSql s
    JOIN OrderItemSql oi ON oi.sessionId = s.id
    JOIN OrderSql o ON o.id = oi.orderId
    WHERE o.studentId = :studentId
      AND s.isDeleted = false
      AND s.date IN :dates
      AND s.status IS NOT NULL
      AND s.status <> 'CANCELLED'
      AND s.status <> 'COMPLETED'
      AND o.status IN ('PENDING', 'PAID')
      AND oi.status IN ('PENDING', 'COMPLETED')
""")
    List<SessionSql> findByStudentAndDates(
            @Param("studentId") String studentId,
            @Param("dates") Set<LocalDate> dates
    );

    @Query("""
    SELECT DISTINCT s
    FROM SessionSql s
    JOIN OrderItemSql oi ON oi.sessionId = s.id
    JOIN OrderSql o ON o.id = oi.orderId
    LEFT JOIN RefundSql r ON r.orderItemId = oi.id AND r.isDeleted = false
    WHERE o.studentId = :studentId
      AND s.isDeleted = false
      AND oi.isDeleted = false
      AND o.isDeleted = false
      AND (oi.status = 'COMPLETED' OR oi.status = 'FAILED')
      AND (r.id IS NULL OR r.status = :rejectedStatus)
    """)
    List<SessionSql> findSessionsWithRejectedOrNoRefundByStudentId(
            @Param("studentId") String studentId,
            @Param("rejectedStatus") com.vn.edufy.common.enums.refund.Status rejectedStatus
    );

    @Query("""
SELECT COUNT(s) > 0 FROM SessionSql s
WHERE s.date = :date\s
  AND s.tutorId = :tutorId\s
  AND s.isDeleted = false\s
  AND (s.status IS NULL OR s.status NOT IN ('COMPLETED', 'CANCELLED'))
  AND :startHour < s.endHour\s
  AND :endHour > s.startHour
""")
    boolean existsOverlappingSession(
            @Param("date") LocalDate date,
            @Param("tutorId") String tutorId,
            @Param("startHour") LocalTime startHour,
            @Param("endHour") LocalTime endHour
    );

    Page<SessionSql> findByStatusAndIsDeletedFalse(Status status, Pageable pageable);

    @Query("""
        SELECT s FROM SessionSql s
        WHERE s.tutorId = :tutorId
          AND FUNCTION('MONTH', s.date) = :month
          AND FUNCTION('YEAR', s.date) = :year
          AND s.status = :status
          AND NOT EXISTS (
                    SELECT 1 FROM PayrollRequestDetailSql prd
                    JOIN PayrollRequestSql pr
                         ON pr.id = prd.payrollRequestId
                    WHERE prd.sessionId = s.id
                      AND pr.status = 'COMPLETED'
                )
    """)
    List<SessionSql> findSessionsByMonthAndStatus(
            @Param("tutorId") String tutorId,
            @Param("month") int month,
            @Param("year") int year,
            @Param("status") Status status);
    @Query("SELECT COUNT(s) FROM SessionSql s WHERE s.isDeleted = false")
    long countAllActive();

    @Query("SELECT COUNT(s) FROM SessionSql s WHERE s.isDeleted = false AND s.status IN :statuses")
    long countByStatuses(@Param("statuses") Set<Status> statuses);

    @Query("SELECT COUNT(s) FROM SessionSql s WHERE s.isDeleted = false AND s.confirm = :confirmed")
    long countByConfirm(@Param("confirmed") boolean confirmed);

    @Query("""
        SELECT COALESCE(SUM(s.price), 0)
        FROM SessionSql s
        WHERE s.isDeleted = false
          AND s.status IN :statuses
          AND s.date BETWEEN :from AND :to
    """)
    BigDecimal sumPriceByStatusesAndDateRange(@Param("statuses") Set<Status> statuses,
                                              @Param("from") java.time.LocalDate from,
                                              @Param("to") java.time.LocalDate to);
    @Query("""
        SELECT s FROM SessionSql s
        WHERE s.tutorId = :tutorId
          AND MONTH(s.date) = :month
          AND YEAR(s.date) = :year
          AND s.isDeleted = false
    """)
    List<SessionSql> findByTutorAndMonth(
            @Param("tutorId") String tutorId,
            @Param("month") int month,
            @Param("year") int year
    );

    @Query("""
            SELECT s.tutorId AS tutorId,
                   COALESCE(SUM(s.price), 0) AS totalAmount
            FROM SessionSql s
            WHERE s.tutorId IN :tutorIds
              AND s.isDeleted = false
              AND s.status = 'COMPLETED'
              AND s.date BETWEEN :startDate AND :endDate
            GROUP BY s.tutorId
            """)
    List<TutorPayrollProjection> sumCompletedSessionPriceByTutorIds(
            @Param("tutorIds") Set<String> tutorIds,
            @Param("startDate") LocalDate startDate,
            @Param("endDate") LocalDate endDate
    );

    @Query("""
        SELECT COUNT(s)
          FROM SessionSql s
         WHERE s.tutorId = :tutorId
           AND s.isDeleted = false
           AND s.date BETWEEN :startDate AND :endDate
           AND (
                s.status IS NULL
                OR s.status NOT IN :excludedStatuses
           )
    """)
    long countActiveSessionsInDateRange(
            @Param("tutorId") String tutorId,
            @Param("startDate") LocalDate startDate,
            @Param("endDate") LocalDate endDate,
            @Param("excludedStatuses") Set<Status> excludedStatuses
    );

    @Query("""
        SELECT COUNT(s)
          FROM SessionSql s
         WHERE s.tutorId = :tutorId
           AND s.isDeleted = false
           AND s.status = 'COMPLETED'
           AND s.date BETWEEN :startDate AND :endDate
    """)
    long countCompletedSessions(
            @Param("tutorId") String tutorId,
            @Param("startDate") LocalDate startDate,
            @Param("endDate") LocalDate endDate
    );
}
