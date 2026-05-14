package com.vn.edufy.infrastructure.repository.admin.impl;

import com.vn.edufy.business.dto.admin.AdminSessionSummaryDTO;
import com.vn.edufy.business.dto.admin.OrderItemAdminSummaryDTO;
import com.vn.edufy.business.dto.admin.TransactionAdminSummaryDTO;
import com.vn.edufy.business.dto.admin.criteria.AdminOrderSearchCriteriaDTO;
import com.vn.edufy.business.repository.admin.AdminOrderReadRepository;
import com.vn.edufy.business.repository.admin.model.AdminOrderDetailReadModel;
import com.vn.edufy.business.repository.admin.model.AdminOrderReadModel;
import com.vn.edufy.common.constant.DateTimeConstant;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import jakarta.persistence.Query;
import java.math.BigDecimal;
import java.sql.Time;
import java.sql.Timestamp;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Repository;
import org.springframework.util.CollectionUtils;
import org.springframework.util.StringUtils;

@Repository
public class AdminOrderRepositorySql implements AdminOrderReadRepository {

    @PersistenceContext
    private EntityManager entityManager;

    @Override
    public Page<AdminOrderReadModel> searchOrders(AdminOrderSearchCriteriaDTO criteria, Pageable pageable) {
        StringBuilder dataSql = new StringBuilder("""
                SELECT o.id,
                       MAX(o.student_id)                            AS student_id,
                       MAX(CONCAT(COALESCE(st.first_name,''),' ',COALESCE(st.last_name,''))) AS student_name,
                       MAX(o.total_amount)                          AS total_amount,
                       MAX(o.status)                                AS status,
                       MAX(o.status)                                AS payment_status,
                       COUNT(DISTINCT oi.id)                        AS session_count,
                       MAX(o.created_date)                          AS created_date,
                       MAX(o.last_modified_date)                    AS last_modified_date
                FROM orders o
                LEFT JOIN students st ON st.id = o.student_id AND COALESCE(st.is_deleted,0)=0
                LEFT JOIN order_items oi ON oi.order_id = o.id AND COALESCE(oi.is_deleted,0)=0
                WHERE COALESCE(o.is_deleted,0)=0
                """);
        Map<String, Object> params = new HashMap<>();
        appendFilters(criteria, dataSql, params);
        dataSql.append(" GROUP BY o.id");
        dataSql.append(buildOrderClause(pageable));

        StringBuilder countSql = new StringBuilder("""
                SELECT COUNT(DISTINCT o.id)
                FROM orders o
                LEFT JOIN students st ON st.id = o.student_id AND COALESCE(st.is_deleted,0)=0
                LEFT JOIN order_items oi ON oi.order_id = o.id AND COALESCE(oi.is_deleted,0)=0
                WHERE COALESCE(o.is_deleted,0)=0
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

        List<AdminOrderReadModel> content = mapOrderRows(dataQuery.getResultList());
        Number total = (Number) countQuery.getSingleResult();
        return new PageImpl<>(content, pageable, total.longValue());
    }

    @Override
    public Optional<AdminOrderDetailReadModel> getOrderDetail(String orderId) {
        String trimmedId = orderId != null ? orderId.trim() : orderId;
        String baseSql = """
                SELECT o.id,
                       o.student_id,
                       CONCAT(COALESCE(st.first_name,''),' ',COALESCE(st.last_name,'')) AS student_name,
                       o.total_amount,
                       o.status,
                       o.status AS payment_status,
                       o.created_date,
                       o.last_modified_date
                FROM orders o
                LEFT JOIN students st ON st.id = o.student_id AND COALESCE(st.is_deleted,0)=0
                WHERE o.id = :orderId %s
                """;
        List<?> rows = entityManager.createNativeQuery(baseSql.formatted("AND COALESCE(o.is_deleted,0)=0"))
                .setParameter("orderId", trimmedId)
                .getResultList();
        if (rows.isEmpty()) {
            rows = entityManager.createNativeQuery(baseSql.formatted(""))
                    .setParameter("orderId", trimmedId)
                    .getResultList();
        }
        if (rows.isEmpty()) {
            return Optional.empty();
        }
        Object[] row = (Object[]) rows.get(0);
        AdminOrderDetailReadModel detail = AdminOrderDetailReadModel.builder()
                .id((String) row[0])
                .studentId((String) row[1])
                .studentName((String) row[2])
                .totalAmount((BigDecimal) row[3])
                .status(row[4] != null ? row[4].toString() : null)
                .paymentStatus(row[5] != null ? row[5].toString() : null)
                .sessions(fetchOrderSessions(orderId))
                .orderItems(fetchOrderItems(orderId))
                .transactions(fetchTransactions(orderId))
                .refunds(List.of())
                .createdDate(row[6] != null ? ((Timestamp) row[6]).toLocalDateTime() : null)
                .lastModifiedDate(row[7] != null ? ((Timestamp) row[7]).toLocalDateTime() : null)
                .build();
        return Optional.of(detail);
    }

    private void appendFilters(AdminOrderSearchCriteriaDTO criteria, StringBuilder sql, Map<String, Object> params) {
        if (criteria == null) {
            return;
        }
        if (StringUtils.hasText(criteria.getKeyword())) {
            sql.append("""
                    AND (
                        LOWER(o.id) LIKE :keyword
                        OR LOWER(st.first_name) LIKE :keyword
                        OR LOWER(st.last_name) LIKE :keyword
                    )
                    """);
            params.put("keyword", "%" + criteria.getKeyword().toLowerCase().trim() + "%");
        }
        if (StringUtils.hasText(criteria.getStudentId())) {
            sql.append(" AND o.student_id = :studentId");
            params.put("studentId", criteria.getStudentId());
        }
        if (!CollectionUtils.isEmpty(criteria.getStatuses())) {
            sql.append(" AND o.status IN :statuses");
            params.put("statuses", criteria.getStatuses());
        }
        if (criteria.getPaymentStatus() != null) {
            sql.append(" AND o.status = :paymentStatus");
            params.put("paymentStatus", criteria.getPaymentStatus());
        }
        if (criteria.getAmountFrom() != null) {
            sql.append(" AND o.total_amount >= :amountFrom");
            params.put("amountFrom", criteria.getAmountFrom());
        }
        if (criteria.getAmountTo() != null) {
            sql.append(" AND o.total_amount <= :amountTo");
            params.put("amountTo", criteria.getAmountTo());
        }
        if (criteria.getCreatedFrom() != null) {
            sql.append(" AND o.created_date >= :createdFrom");
            params.put("createdFrom", criteria.getCreatedFrom());
        }
        if (criteria.getCreatedTo() != null) {
            sql.append(" AND o.created_date <= :createdTo");
            params.put("createdTo", criteria.getCreatedTo());
        }
    }

    private String buildOrderClause(Pageable pageable) {
        if (pageable == null || pageable.getSort().isUnsorted()) {
            return " ORDER BY MAX(o.created_date) DESC";
        }
        List<String> orderParts = new ArrayList<>();
        pageable.getSort().forEach(order -> {
            String property = order.getProperty();
            String direction = order.isAscending() ? "ASC" : "DESC";
            switch (property) {
                case "totalAmount" -> orderParts.add("MAX(o.total_amount) " + direction);
                case "createdDate" -> orderParts.add("MAX(o.created_date) " + direction);
                default -> orderParts.add("MAX(o.created_date) DESC");
            }
        });
        return " ORDER BY " + String.join(", ", orderParts);
    }

    @SuppressWarnings("unchecked")
    private List<AdminOrderReadModel> mapOrderRows(List<?> rows) {
        List<AdminOrderReadModel> result = new ArrayList<>();
        for (Object obj : rows) {
            Object[] row = (Object[]) obj;
            int idx = 0;
            String id = (String) row[idx++];
            String studentId = (String) row[idx++];
            String studentName = (String) row[idx++];
            BigDecimal total = (BigDecimal) row[idx++];
            String status = row[idx] != null ? row[idx].toString() : null;
            idx++;
            String paymentStatus = row[idx] != null ? row[idx].toString() : null;
            idx++;
            int sessionCount = ((Number) row[idx++]).intValue();
            LocalDateTime createdDate = row[idx] != null ? ((Timestamp) row[idx]).toLocalDateTime() : null;
            idx++;
            LocalDateTime lastModified = row[idx] != null ? ((Timestamp) row[idx]).toLocalDateTime() : null;

            result.add(AdminOrderReadModel.builder()
                    .id(id)
                    .studentId(studentId)
                    .studentName(studentName)
                    .totalAmount(total)
                    .status(status)
                    .paymentStatus(paymentStatus)
                    .sessionCount(sessionCount)
                    .createdDate(createdDate)
                    .lastModifiedDate(lastModified)
                    .build());
        }
        return result;
    }

    private List<AdminSessionSummaryDTO> fetchOrderSessions(String orderId) {
        String sql = """
                SELECT s.id, s.name, s.tutor_id,
                       CONCAT(COALESCE(t.first_name,''),' ',COALESCE(t.last_name,'')) AS tutor_name,
                       st.id AS student_id,
                       CONCAT(COALESCE(st.first_name,''),' ',COALESCE(st.last_name,'')) AS student_name,
                       s.subject_id, sub.name,
                       s.date, s.start_hour, s.end_hour,
                       s.price, s.status,
                       o.status AS payment_status,
                       s.created_date, s.last_modified_date
                FROM order_items oi
                JOIN sessions s ON s.id = oi.session_id AND COALESCE(s.is_deleted,0)=0
                LEFT JOIN tutors t ON t.id = s.tutor_id AND COALESCE(t.is_deleted,0)=0
                LEFT JOIN orders o ON o.id = oi.order_id AND COALESCE(o.is_deleted,0)=0
                LEFT JOIN students st ON st.id = o.student_id AND COALESCE(st.is_deleted,0)=0
                LEFT JOIN subjects sub ON sub.id = s.subject_id AND COALESCE(sub.is_deleted,0)=0
                WHERE oi.order_id = :orderId AND COALESCE(oi.is_deleted,0)=0
                """;
        List<?> rows = entityManager.createNativeQuery(sql)
                .setParameter("orderId", orderId)
                .getResultList();
        List<AdminSessionSummaryDTO> sessions = new ArrayList<>();
        for (Object obj : rows) {
            Object[] row = (Object[]) obj;
            int idx = 0;
            String sessionId = (String) row[idx++];
            String sessionName = (String) row[idx++];
            String tutorId = (String) row[idx++];
            String tutorName = (String) row[idx++];
            String studentId = (String) row[idx++];
            String studentName = (String) row[idx++];
            String subjectId = (String) row[idx++];
            String subjectName = (String) row[idx++];
            LocalDate date = toLocalDate(row[idx]);
            idx++;
            LocalTime start = row[idx] != null ? ((Time) row[idx]).toLocalTime() : null;
            idx++;
            LocalTime end = row[idx] != null ? ((Time) row[idx]).toLocalTime() : null;
            idx++;
            BigDecimal price = (BigDecimal) row[idx++];
            String status = row[idx] != null ? row[idx].toString() : null;
            idx++;
            String paymentStatus = row[idx] != null ? row[idx].toString() : null;
            idx++;
            LocalDateTime created = row[idx] != null ? ((Timestamp) row[idx]).toLocalDateTime() : null;
            idx++;
            LocalDateTime lastModified = row[idx] != null ? ((Timestamp) row[idx]).toLocalDateTime() : null;

            sessions.add(AdminSessionSummaryDTO.builder()
                    .id(sessionId)
                    .name(sessionName)
                    .tutorId(tutorId)
                    .tutorName(tutorName)
                    .studentId(studentId)
                    .studentName(studentName)
                    .subjectId(subjectId)
                    .subjectName(subjectName)
                    .date(date)
                    .startHour(start)
                    .endHour(end)
                    .price(price)
                    .status(status)
                    .paymentStatus(paymentStatus)
                    .orderId(orderId)
                    .orderStatus(paymentStatus)
                    .createdDate(created)
                    .lastModifiedDate(lastModified)
                    .allowedActions(List.of())
                    .build());
        }
        return sessions;
    }

    private LocalDate toLocalDate(Object value) {
        if (value == null) {
            return null;
        }
        if (value instanceof java.sql.Date d) {
            return d.toLocalDate();
        }
        if (value instanceof Timestamp ts) {
            return ts.toLocalDateTime().toLocalDate();
        }
        if (value instanceof java.util.Date ud) {
            return ud.toInstant().atZone(DateTimeConstant.VIETNAM_ZONE_ID).toLocalDate();
        }
        return null;
    }

    private List<OrderItemAdminSummaryDTO> fetchOrderItems(String orderId) {
        String sql = """
                SELECT oi.id, oi.order_id, oi.session_id, s.name, s.date, s.start_hour, s.end_hour,
                       oi.price, oi.status, oi.created_date
                FROM order_items oi
                LEFT JOIN sessions s ON s.id = oi.session_id AND COALESCE(s.is_deleted,0)=0
                WHERE oi.order_id = :orderId AND COALESCE(oi.is_deleted,0)=0
                ORDER BY oi.created_date DESC
                """;
        List<?> rows = entityManager.createNativeQuery(sql)
                .setParameter("orderId", orderId)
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
                    .price((BigDecimal) row[7])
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
                    .amount((BigDecimal) row[4])
                    .status(row[5] != null ? row[5].toString() : null)
                    .createdDate(row[6] != null ? ((Timestamp) row[6]).toLocalDateTime() : null)
                    .expiresAt(row[7] != null ? ((Timestamp) row[7]).toLocalDateTime() : null)
                    .build());
        }
        return transactions;
    }
}
