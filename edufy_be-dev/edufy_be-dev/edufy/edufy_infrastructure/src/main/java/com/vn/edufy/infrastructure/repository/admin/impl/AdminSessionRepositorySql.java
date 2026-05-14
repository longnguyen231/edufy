package com.vn.edufy.infrastructure.repository.admin.impl;

import com.vn.edufy.business.dto.admin.OrderItemAdminSummaryDTO;
import com.vn.edufy.business.dto.admin.TransactionAdminSummaryDTO;
import com.vn.edufy.business.dto.admin.TutorProfileDTO;
import com.vn.edufy.business.dto.admin.StudentProfileDTO;
import com.vn.edufy.business.dto.admin.criteria.AdminSessionSearchCriteriaDTO;
import com.vn.edufy.business.repository.admin.AdminSessionReadRepository;
import com.vn.edufy.business.repository.admin.model.AdminSessionDetailReadModel;
import com.vn.edufy.business.repository.admin.model.AdminSessionReadModel;
import com.vn.edufy.common.constant.DateTimeConstant;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import jakarta.persistence.Query;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Repository;
import org.springframework.util.CollectionUtils;
import org.springframework.util.StringUtils;

import java.sql.Date;
import java.sql.Time;
import java.sql.Timestamp;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@Repository
public class AdminSessionRepositorySql implements AdminSessionReadRepository {

    @PersistenceContext
    private EntityManager entityManager;

    private static final String SESSION_BASE_SELECT = """
            SELECT s.id,
                   MAX(s.name)                                     AS name,
                   MAX(s.tutor_id)                                 AS tutor_id,
                   MAX(CONCAT(COALESCE(t.first_name,''),' ',COALESCE(t.last_name,''))) AS tutor_name,
                   MAX(st.id)                                      AS student_id,
                   MAX(CONCAT(COALESCE(st.first_name,''),' ',COALESCE(st.last_name,''))) AS student_name,
                   MAX(s.subject_id)                               AS subject_id,
                   MAX(sub.name)                                   AS subject_name,
                   MAX(s.date)                                     AS session_date,
                   MAX(s.start_hour)                               AS start_hour,
                   MAX(s.end_hour)                                 AS end_hour,
                   MAX(s.price)                                    AS price,
                   MAX(s.status)                                   AS session_status,
                   COALESCE(MAX(o.status), 'PENDING')              AS payment_status,
                   MAX(o.id)                                       AS order_id,
                   MAX(o.status)                                   AS order_status,
                   MAX(oi.status)                                  AS order_item_status,
                   MAX(tr.status)                                  AS transaction_status,
                   MAX(s.created_date)                             AS created_date,
                   MAX(s.last_modified_date)                       AS last_modified_date
            FROM sessions s
            LEFT JOIN tutors t ON t.id = s.tutor_id AND COALESCE(t.is_deleted,0)=0
            LEFT JOIN order_items oi ON oi.session_id = s.id AND COALESCE(oi.is_deleted,0)=0
            LEFT JOIN orders o ON o.id = oi.order_id AND COALESCE(o.is_deleted,0)=0
            LEFT JOIN students st ON st.id = o.student_id AND COALESCE(st.is_deleted,0)=0
            LEFT JOIN subjects sub ON sub.id = s.subject_id AND COALESCE(sub.is_deleted,0)=0
            LEFT JOIN transactions tr ON tr.entity_id = o.id AND tr.entity_type = 'ORDER' AND COALESCE(tr.is_deleted,0)=0
            WHERE COALESCE(s.is_deleted,0)=0
            """;

    @Override
    public Page<AdminSessionReadModel> searchSessions(AdminSessionSearchCriteriaDTO criteria, Pageable pageable) {
        StringBuilder dataSql = new StringBuilder(SESSION_BASE_SELECT);
        Map<String, Object> params = new HashMap<>();
        appendFilters(criteria, dataSql, params);
        dataSql.append(" GROUP BY s.id ");
        dataSql.append(buildOrderClause(pageable));

        StringBuilder countSql = new StringBuilder("""
                SELECT COUNT(DISTINCT s.id)
                FROM sessions s
                LEFT JOIN tutors t ON t.id = s.tutor_id AND COALESCE(t.is_deleted,0)=0
                LEFT JOIN order_items oi ON oi.session_id = s.id AND COALESCE(oi.is_deleted,0)=0
                LEFT JOIN orders o ON o.id = oi.order_id AND COALESCE(o.is_deleted,0)=0
                LEFT JOIN students st ON st.id = o.student_id AND COALESCE(st.is_deleted,0)=0
                LEFT JOIN subjects sub ON sub.id = s.subject_id AND COALESCE(sub.is_deleted,0)=0
                WHERE COALESCE(s.is_deleted,0)=0
                """);
        appendFilters(criteria, countSql, params);

        Query dataQuery = entityManager.createNativeQuery(dataSql.toString());
        Query countQuery = entityManager.createNativeQuery(countSql.toString());
        params.forEach((k, v) -> {
            dataQuery.setParameter(k, v);
            countQuery.setParameter(k, v);
        });
        dataQuery.setFirstResult((int) pageable.getOffset());
        dataQuery.setMaxResults(pageable.getPageSize());

        List<AdminSessionReadModel> content = mapSessionRows(dataQuery.getResultList());
        Number total = (Number) countQuery.getSingleResult();
        return new PageImpl<>(content, pageable, total.longValue());
    }

    @Override
    public Optional<AdminSessionDetailReadModel> getSessionDetail(String sessionId) {
        String sql = SESSION_BASE_SELECT + " AND s.id = :sessionId GROUP BY s.id";
        Query query = entityManager.createNativeQuery(sql);
        query.setParameter("sessionId", sessionId);
        List<?> rows = query.getResultList();
        if (rows.isEmpty()) {
            return Optional.empty();
        }
        AdminSessionReadModel summary = mapSessionRows(rows).get(0);
        TutorProfileDTO tutor = fetchTutorProfile(summary.getTutorId());
        StudentProfileDTO student = fetchStudentProfile(summary.getStudentId());
        List<OrderItemAdminSummaryDTO> orderItems = fetchOrderItems(sessionId);
        List<TransactionAdminSummaryDTO> transactions = summary.getOrderId() == null
                ? List.of()
                : fetchTransactions(summary.getOrderId());

        AdminSessionDetailReadModel detail = AdminSessionDetailReadModel.builder()
                .id(summary.getId())
                .name(summary.getName())
                .tutor(tutor)
                .student(student)
                .subjectId(summary.getSubjectId())
                .subjectName(summary.getSubjectName())
                .date(summary.getDate())
                .startHour(summary.getStartHour())
                .endHour(summary.getEndHour())
                .price(summary.getPrice())
                .status(summary.getStatus())
                .paymentStatus(summary.getPaymentStatus())
                .orderId(summary.getOrderId())
                .orderStatus(summary.getOrderStatus())
                .orderItemStatus(summary.getOrderItemStatus())
                .transactionStatus(summary.getTransactionStatus())
                .orderItems(orderItems)
                .transactions(transactions)
                .refunds(List.of())
                .notes(List.of())
                .timeline(List.of())
                .allowedActions(List.of())
                .createdDate(summary.getCreatedDate())
                .lastModifiedDate(summary.getLastModifiedDate())
                .build();
        return Optional.of(detail);
    }

    private void appendFilters(AdminSessionSearchCriteriaDTO criteria, StringBuilder sql, Map<String, Object> params) {
        if (criteria == null) {
            return;
        }
        if (StringUtils.hasText(criteria.getKeyword())) {
            sql.append("""
                    AND (
                        LOWER(s.name) LIKE :keyword
                        OR LOWER(t.first_name) LIKE :keyword
                        OR LOWER(t.last_name) LIKE :keyword
                        OR LOWER(st.first_name) LIKE :keyword
                        OR LOWER(st.last_name) LIKE :keyword
                    )
                    """);
            params.put("keyword", "%" + criteria.getKeyword().toLowerCase().trim() + "%");
        }
        if (!CollectionUtils.isEmpty(criteria.getTutorIds())) {
            sql.append(" AND s.tutor_id IN :tutorIds");
            params.put("tutorIds", criteria.getTutorIds());
        }
        if (!CollectionUtils.isEmpty(criteria.getStudentIds())) {
            sql.append(" AND o.student_id IN :studentIds");
            params.put("studentIds", criteria.getStudentIds());
        }
        if (!CollectionUtils.isEmpty(criteria.getSubjectIds())) {
            sql.append(" AND s.subject_id IN :subjectIds");
            params.put("subjectIds", criteria.getSubjectIds());
        }
        if (!CollectionUtils.isEmpty(criteria.getStatuses())) {
            sql.append(" AND s.status IN :statuses");
            params.put("statuses", criteria.getStatuses());
        }
        if (!CollectionUtils.isEmpty(criteria.getPaymentStatuses())) {
            sql.append(" AND COALESCE(o.status, 'PENDING') IN :paymentStatuses");
            params.put("paymentStatuses", criteria.getPaymentStatuses());
        } else if (criteria.getPaymentStatus() != null) {
            sql.append(" AND COALESCE(o.status, 'PENDING') = :paymentStatus");
            params.put("paymentStatus", criteria.getPaymentStatus());
        }
        if (criteria.getDateFrom() != null) {
            sql.append(" AND s.date >= :dateFrom");
            params.put("dateFrom", criteria.getDateFrom());
        }
        if (criteria.getDateTo() != null) {
            sql.append(" AND s.date <= :dateTo");
            params.put("dateTo", criteria.getDateTo());
        }
    }

    private String buildOrderClause(Pageable pageable) {
        if (pageable == null || pageable.getSort().isUnsorted()) {
            return " ORDER BY MAX(s.date) DESC, MAX(s.start_hour) DESC";
        }
        List<String> orderParts = new ArrayList<>();
        pageable.getSort().forEach(order -> {
            String property = order.getProperty();
            String direction = order.isAscending() ? "ASC" : "DESC";
            switch (property) {
                case "scheduledAt", "date" -> orderParts.add("MAX(s.date) " + direction);
                case "createdDate" -> orderParts.add("MAX(s.created_date) " + direction);
                case "price" -> orderParts.add("MAX(s.price) " + direction);
                default -> orderParts.add("MAX(s.created_date) DESC");
            }
        });
        return " ORDER BY " + String.join(", ", orderParts);
    }

    @SuppressWarnings("unchecked")
    private List<AdminSessionReadModel> mapSessionRows(List<?> rows) {
        List<AdminSessionReadModel> result = new ArrayList<>();
        for (Object rowObj : rows) {
            Object[] row = (Object[]) rowObj;
            int idx = 0;
            String id = (String) row[idx++];
            String name = (String) row[idx++];
            String tutorId = (String) row[idx++];
            String tutorName = (String) row[idx++];
            String studentId = (String) row[idx++];
            String studentName = (String) row[idx++];
            String subjectId = (String) row[idx++];
            String subjectName = (String) row[idx++];
            LocalDate date = toLocalDate(row[idx]);
            idx++;
            LocalTime startHour = row[idx] != null ? ((Time) row[idx]).toLocalTime() : null;
            idx++;
            LocalTime endHour = row[idx] != null ? ((Time) row[idx]).toLocalTime() : null;
            idx++;
            java.math.BigDecimal price = (java.math.BigDecimal) row[idx++];
            String status = row[idx] != null ? row[idx].toString() : null;
            idx++;
            String paymentStatus = row[idx] != null ? row[idx].toString() : null;
            idx++;
            String orderId = (String) row[idx++];
            String orderStatus = row[idx] != null ? row[idx].toString() : null;
            idx++;
            String orderItemStatus = row[idx] != null ? row[idx].toString() : null;
            idx++;
            String transactionStatus = row[idx] != null ? row[idx].toString() : null;
            idx++;
            LocalDateTime createdDate = row[idx] != null ? ((Timestamp) row[idx]).toLocalDateTime() : null;
            idx++;
            LocalDateTime lastModifiedDate = row[idx] != null ? ((Timestamp) row[idx]).toLocalDateTime() : null;

            result.add(AdminSessionReadModel.builder()
                    .id(id)
                    .name(name)
                    .tutorId(tutorId)
                    .tutorName(tutorName)
                    .studentId(studentId)
                    .studentName(studentName)
                    .subjectId(subjectId)
                    .subjectName(subjectName)
                    .date(date)
                    .startHour(startHour)
                    .endHour(endHour)
                    .price(price)
                    .status(status)
                    .paymentStatus(paymentStatus)
                    .orderId(orderId)
                    .orderStatus(orderStatus)
                    .orderItemStatus(orderItemStatus)
                    .transactionStatus(transactionStatus)
                    .createdDate(createdDate)
                    .lastModifiedDate(lastModifiedDate)
                    .build());
        }
        return result;
    }

    private TutorProfileDTO fetchTutorProfile(String tutorId) {
        if (!StringUtils.hasText(tutorId)) {
            return null;
        }
        String sql = """
                SELECT username, email, first_name, last_name, phone_number, address, avatar, date_of_birth, is_verified, status
                FROM tutors
                WHERE id = :tutorId AND COALESCE(is_deleted,0)=0
                """;
        List<?> rows = entityManager.createNativeQuery(sql)
                .setParameter("tutorId", tutorId)
                .getResultList();
        if (rows.isEmpty()) {
            return null;
        }
        Object[] row = (Object[]) rows.get(0);
        return TutorProfileDTO.builder()
                .id(tutorId)
                .username((String) row[0])
                .email((String) row[1])
                .firstName((String) row[2])
                .lastName((String) row[3])
                .phoneNumber((String) row[4])
                .address((String) row[5])
                .avatar((String) row[6])
                .dateOfBirth(row[7] != null ? ((Timestamp) row[7]).toLocalDateTime().toLocalDate() : null)
                .verified(toBoolean(row[8]))
                .status(row[9] != null ? row[9].toString() : null)
                .build();
    }

    private StudentProfileDTO fetchStudentProfile(String studentId) {
        if (!StringUtils.hasText(studentId)) {
            return null;
        }
        String sql = """
                SELECT username, email, first_name, last_name, phone, avatar, date_of_birth, is_verified
                FROM students
                WHERE id = :studentId AND COALESCE(is_deleted,0)=0
                """;
        List<?> rows = entityManager.createNativeQuery(sql)
                .setParameter("studentId", studentId)
                .getResultList();
        if (rows.isEmpty()) {
            return null;
        }
        Object[] row = (Object[]) rows.get(0);
        return StudentProfileDTO.builder()
                .id(studentId)
                .username((String) row[0])
                .email((String) row[1])
                .firstName((String) row[2])
                .lastName((String) row[3])
                .phone((String) row[4])
                .avatar((String) row[5])
                .dateOfBirth(row[6] != null ? ((Timestamp) row[6]).toLocalDateTime().toLocalDate() : null)
                .verified(toBoolean(row[7]))
                .build();
    }

    private List<OrderItemAdminSummaryDTO> fetchOrderItems(String sessionId) {
        String sql = """
                SELECT oi.id, oi.order_id, oi.session_id, s.name, s.date, s.start_hour, s.end_hour,
                       oi.price, oi.status, oi.created_date
                FROM order_items oi
                LEFT JOIN sessions s ON s.id = oi.session_id
                WHERE oi.session_id = :sessionId AND COALESCE(oi.is_deleted,0)=0
                ORDER BY oi.created_date DESC
                """;
        List<?> rows = entityManager.createNativeQuery(sql)
                .setParameter("sessionId", sessionId)
                .getResultList();
        List<OrderItemAdminSummaryDTO> items = new ArrayList<>();
        for (Object obj : rows) {
            Object[] row = (Object[]) obj;
            items.add(OrderItemAdminSummaryDTO.builder()
                    .id((String) row[0])
                    .orderId((String) row[1])
                    .sessionId((String) row[2])
                    .sessionName((String) row[3])
                    .sessionDate(toLocalDate(row[4]))
                    .sessionStartHour(row[5] != null ? ((Time) row[5]).toLocalTime() : null)
                    .sessionEndHour(row[6] != null ? ((Time) row[6]).toLocalTime() : null)
                    .price((java.math.BigDecimal) row[7])
                    .status(row[8] != null ? row[8].toString() : null)
                    .createdDate(row[9] != null ? ((Timestamp) row[9]).toLocalDateTime() : null)
                    .build());
        }
        return items;
    }

    private List<TransactionAdminSummaryDTO> fetchTransactions(String orderId) {
        String sql = """
                SELECT id, transaction_code, entity_id, entity_type, amount, status, created_date, expires_at
                FROM transactions
                WHERE entity_id = :orderId AND entity_type = 'ORDER' AND COALESCE(is_deleted,0)=0
                ORDER BY created_date DESC
                """;
        List<?> rows = entityManager.createNativeQuery(sql)
                .setParameter("orderId", orderId)
                .getResultList();
        List<TransactionAdminSummaryDTO> transactions = new ArrayList<>();
        for (Object obj : rows) {
            Object[] row = (Object[]) obj;
            transactions.add(TransactionAdminSummaryDTO.builder()
                    .id((String) row[0])
                    .transactionCode((String) row[1])
                    .entityId((String) row[2])
                    .entityType(row[3] != null ? row[3].toString() : null)
                    .amount((java.math.BigDecimal) row[4])
                    .status(row[5] != null ? row[5].toString() : null)
                    .createdDate(row[6] != null ? ((Timestamp) row[6]).toLocalDateTime() : null)
                    .expiresAt(row[7] != null ? ((Timestamp) row[7]).toLocalDateTime() : null)
                    .build());
        }
        return transactions;
    }

    private LocalDate toLocalDate(Object value) {
        if (value == null) {
            return null;
        }
        if (value instanceof Date date) {
            return date.toLocalDate();
        }
        if (value instanceof Timestamp ts) {
            return ts.toLocalDateTime().toLocalDate();
        }
        if (value instanceof java.util.Date utilDate) {
            return utilDate.toInstant().atZone(DateTimeConstant.VIETNAM_ZONE_ID).toLocalDate();
        }
        return null;
    }

    private Boolean toBoolean(Object value) {
        if (value == null) {
            return null;
        }
        if (value instanceof Boolean b) {
            return b;
        }
        if (value instanceof Number n) {
            return n.intValue() != 0;
        }
        return Boolean.FALSE;
    }
}
