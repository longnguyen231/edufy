package com.vn.edufy.infrastructure.repository;

import com.vn.edufy.business.repository.StudentMetricsRepository;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.time.LocalDate;

@Repository
public class StudentMetricsRepositoryImpl implements StudentMetricsRepository {

    private static final String SESSION_SQL = """
            SELECT
                COUNT(DISTINCT s.id) AS total_sessions,
                SUM(CASE WHEN s.status = 'COMPLETED' THEN 1 ELSE 0 END) AS completed_sessions,
                SUM(CASE WHEN s.status IN ('PENDING','CONFIRMED','HOLDING') THEN 1 ELSE 0 END) AS upcoming_sessions,
                SUM(CASE WHEN s.status IN ('CANCELLED','CANCELLED_BY_STUDENT','CANCELLED_BY_TUTOR') THEN 1 ELSE 0 END) AS cancelled_sessions,
                COUNT(DISTINCT s.tutor_id) AS tutors_engaged,
                MAX(s.date) AS last_session_date
            FROM orders o
            JOIN order_items oi ON oi.order_id = o.id AND COALESCE(oi.is_deleted, 0) = 0
            JOIN sessions s ON s.id = oi.session_id AND COALESCE(s.is_deleted, 0) = 0
            WHERE o.student_id = :studentId
              AND COALESCE(o.is_deleted, 0) = 0
            """;

    private static final String AMOUNT_SQL = """
            SELECT
                COALESCE(SUM(CASE WHEN oi.status = 'COMPLETED' THEN oi.price END), 0) AS total_spent,
                COALESCE(SUM(CASE WHEN oi.status = 'REFUNDED' THEN oi.price END), 0) AS refunded_amount,
                COALESCE(AVG(CASE WHEN oi.status = 'COMPLETED' THEN oi.price END), 0) AS avg_price
            FROM orders o
            JOIN order_items oi ON oi.order_id = o.id AND COALESCE(oi.is_deleted, 0) = 0
            WHERE o.student_id = :studentId
              AND COALESCE(o.is_deleted, 0) = 0
            """;

    private static final String FAV_SQL = """
            SELECT COUNT(1)
            FROM favourite_tutors ft
            WHERE ft.student_id = :studentId
              AND COALESCE(ft.is_deleted, 0) = 0
            """;

    @PersistenceContext
    private EntityManager entityManager;

    @Override
    public Object[] getSessionMetrics(String studentId) {
        return (Object[]) entityManager.createNativeQuery(SESSION_SQL)
                .setParameter("studentId", studentId)
                .getSingleResult();
    }

    @Override
    public Object[] getAmountMetrics(String studentId) {
        return (Object[]) entityManager.createNativeQuery(AMOUNT_SQL)
                .setParameter("studentId", studentId)
                .getSingleResult();
    }

    @Override
    public Long getFavouriteCount(String studentId) {
        Number result = (Number) entityManager.createNativeQuery(FAV_SQL)
                .setParameter("studentId", studentId)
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

    private LocalDate toLocalDate(Object[] row, int index) {
        if (row == null || row.length <= index) {
            return null;
        }
        Object value = row[index];
        if (value == null) {
            return null;
        }
        if (value instanceof java.sql.Date sqlDate) {
            return sqlDate.toLocalDate();
        }
        if (value instanceof java.sql.Timestamp ts) {
            return ts.toLocalDateTime().toLocalDate();
        }
        if (value instanceof java.time.LocalDate localDate) {
            return localDate;
        }
        return LocalDate.parse(value.toString());
    }
}
