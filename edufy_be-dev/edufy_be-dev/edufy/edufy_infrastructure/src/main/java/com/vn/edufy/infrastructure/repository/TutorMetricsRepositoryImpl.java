package com.vn.edufy.infrastructure.repository;

import com.vn.edufy.business.dto.tutor.admin.TutorMetrics;
import com.vn.edufy.business.repository.TutorMetricsRepository;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;

@Repository
public class TutorMetricsRepositoryImpl implements TutorMetricsRepository {

    private static final String SESSION_SQL = """
            SELECT
                COUNT(*) AS total_sessions,
                SUM(CASE WHEN s.status = 'COMPLETED' THEN 1 ELSE 0 END) AS completed_sessions,
                SUM(CASE WHEN s.status IS NULL OR s.status IN ('PENDING','CONFIRMED','HOLDING') THEN 1 ELSE 0 END) AS upcoming_sessions,
                SUM(CASE WHEN s.status IN ('CANCELLED','CANCELLED_BY_STUDENT','CANCELLED_BY_TUTOR') THEN 1 ELSE 0 END) AS cancelled_sessions
            FROM sessions s
            WHERE s.tutor_id = :tutorId
              AND COALESCE(s.is_deleted, 0) = 0
            """;

    private static final String REVENUE_SQL = """
            SELECT
                COALESCE(SUM(CASE WHEN oi.status = 'COMPLETED' THEN oi.price END), 0) AS total_revenue,
                COALESCE(SUM(CASE WHEN oi.status = 'REFUNDED' THEN oi.price END), 0) AS refunded_amount,
                COALESCE(AVG(CASE WHEN oi.status = 'COMPLETED' THEN oi.price END), 0) AS avg_price,
                COALESCE(COUNT(DISTINCT o.student_id), 0) AS total_students
            FROM sessions s
            LEFT JOIN order_items oi ON oi.session_id = s.id AND COALESCE(oi.is_deleted, 0) = 0
            LEFT JOIN orders o ON o.id = oi.order_id AND COALESCE(o.is_deleted, 0) = 0
            WHERE s.tutor_id = :tutorId
              AND COALESCE(s.is_deleted, 0) = 0
            """;

    private static final String FAVOURITE_SQL = """
            SELECT COUNT(*)
            FROM favourite_tutors ft
            WHERE ft.tutor_id = :tutorId
              AND COALESCE(ft.is_deleted, 0) = 0
            """;

    @PersistenceContext
    private EntityManager entityManager;

    @Override
    public Object[] getSessionMetrics(String tutorId) {
        return (Object[]) entityManager.createNativeQuery(SESSION_SQL)
                .setParameter("tutorId", tutorId)
                .getSingleResult();
    }

    @Override
    public Object[] getRevenueMetrics(String tutorId) {
        return (Object[]) entityManager.createNativeQuery(REVENUE_SQL)
                .setParameter("tutorId", tutorId)
                .getSingleResult();
    }

    @Override
    public Long getFavouriteCount(String tutorId) {
        Number result = (Number) entityManager.createNativeQuery(FAVOURITE_SQL)
                .setParameter("tutorId", tutorId)
                .getSingleResult();
        return result == null ? 0L : result.longValue();
    }

    private long toLong(Object[] row, int index) {
        if (row == null || row.length <= index) {
            return 0L;
        }
        return toLong(row[index]);
    }

    private long toLong(Object value) {
        if (value == null) {
            return 0L;
        }
        if (value instanceof Number number) {
            return number.longValue();
        }
        return Long.parseLong(value.toString());
    }

    private BigDecimal toBigDecimal(Object[] row, int index) {
        if (row == null || row.length <= index) {
            return BigDecimal.ZERO;
        }
        return toBigDecimal(row[index]);
    }

    private BigDecimal toBigDecimal(Object value) {
        if (value == null) {
            return BigDecimal.ZERO;
        }
        if (value instanceof BigDecimal bigDecimal) {
            return bigDecimal;
        }
        if (value instanceof Number number) {
            return new BigDecimal(number.toString());
        }
        return new BigDecimal(value.toString());
    }
}
