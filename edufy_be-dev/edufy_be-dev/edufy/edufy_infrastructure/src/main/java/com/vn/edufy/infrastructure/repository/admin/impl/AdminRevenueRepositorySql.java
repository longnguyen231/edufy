package com.vn.edufy.infrastructure.repository.admin.impl;

import com.vn.edufy.business.dto.admin.revenue.*;
import com.vn.edufy.business.repository.admin.AdminRevenueReadRepository;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import jakarta.persistence.Query;
import java.math.BigDecimal;
import java.sql.Date;
import java.sql.Timestamp;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Repository;
import org.springframework.util.StringUtils;

@Repository
@RequiredArgsConstructor
public class AdminRevenueRepositorySql implements AdminRevenueReadRepository {

    private static final List<String> REVENUE_ORDER_ITEM_STATUSES = List.of("COMPLETED");
    private static final List<String> REFUND_ORDER_ITEM_STATUSES = List.of("REFUNDED");

    @PersistenceContext
    private EntityManager entityManager;

    @Override
    public RevenueTotalsDTO computeTotals(LocalDate from, LocalDate to) {
        BigDecimal sessionRevenue = sumSessionRevenue(from, to);
        BigDecimal subscriptionRevenue = sumSubscriptionRevenue(from, to);
        long orderCount = countOrders(from, to);
        long transactionCount = countSubscriptionTransactions(from, to);
        return RevenueTotalsDTO.builder()
                .sessionRevenue(sessionRevenue)
                .subscriptionRevenue(subscriptionRevenue)
                .orderCount(orderCount)
                .transactionCount(transactionCount)
                .build();
    }

    @Override
    public List<RevenueSeriesPointDTO> buildTimeSeries(LocalDate from, LocalDate to, RevenueGroupByDTO groupBy) {
        RevenueGroupByDTO safeGroupBy = groupBy == null ? RevenueGroupByDTO.DAY : groupBy;
        Map<LocalDate, RevenueSeriesPointDTO> points = new HashMap<>();

        String sessionBucketExpr = buildBucketExpression("COALESCE(s.date, DATE(oi.created_date))", safeGroupBy);
        String sessionSql = """
                SELECT %s AS bucket,
                       SUM(CASE WHEN oi.status IN (:revenueStatuses) THEN oi.price ELSE 0 END) AS completed_amount,
                       SUM(CASE WHEN oi.status IN (:refundStatuses) THEN oi.price ELSE 0 END) AS refunded_amount
                FROM order_items oi
                LEFT JOIN sessions s ON s.id = oi.session_id AND COALESCE(s.is_deleted,0)=0
                WHERE COALESCE(oi.is_deleted,0)=0
                  AND oi.status IN (:validStatuses)
                  AND (COALESCE(s.date, DATE(oi.created_date)) BETWEEN :fromDate AND :toDate)
                GROUP BY bucket
                """.formatted(sessionBucketExpr);
        Query sessionQuery = entityManager.createNativeQuery(sessionSql);
        sessionQuery.setParameter("revenueStatuses", REVENUE_ORDER_ITEM_STATUSES);
        sessionQuery.setParameter("refundStatuses", REFUND_ORDER_ITEM_STATUSES);
        sessionQuery.setParameter("validStatuses", mergeStatuses());
        sessionQuery.setParameter("fromDate", Date.valueOf(from));
        sessionQuery.setParameter("toDate", Date.valueOf(to));

        for (Object rowObj : sessionQuery.getResultList()) {
            Object[] row = (Object[]) rowObj;
            LocalDate bucket = ((Date) row[0]).toLocalDate();
            BigDecimal completed = (BigDecimal) row[1];
            BigDecimal refunded = (BigDecimal) row[2];
            RevenueSeriesPointDTO point = points.computeIfAbsent(bucket, d -> RevenueSeriesPointDTO.builder()
                    .bucketStart(d)
                    .sessionRevenue(BigDecimal.ZERO)
                    .subscriptionRevenue(BigDecimal.ZERO)
                    .build());
            point.setSessionRevenue(safe(point.getSessionRevenue()).add(safe(completed)).subtract(safe(refunded)));
        }

        String subscriptionBucketExpr = buildBucketExpression("DATE(tr.created_date)", safeGroupBy);
        String subscriptionSql = """
                SELECT %s AS bucket,
                       SUM(tr.amount) AS revenue
                FROM transactions tr
                WHERE COALESCE(tr.is_deleted,0)=0
                  AND tr.entity_type = 'TUTOR_SUBSCRIPTION'
                  AND tr.status = 'SUCCESS'
                  AND DATE(tr.created_date) BETWEEN :fromDate AND :toDate
                GROUP BY bucket
                """.formatted(subscriptionBucketExpr);
        Query subscriptionQuery = entityManager.createNativeQuery(subscriptionSql);
        subscriptionQuery.setParameter("fromDate", Date.valueOf(from));
        subscriptionQuery.setParameter("toDate", Date.valueOf(to));
        for (Object rowObj : subscriptionQuery.getResultList()) {
            Object[] row = (Object[]) rowObj;
            LocalDate bucket = ((Date) row[0]).toLocalDate();
            BigDecimal amount = (BigDecimal) row[1];
            RevenueSeriesPointDTO point = points.computeIfAbsent(bucket, d -> RevenueSeriesPointDTO.builder()
                    .bucketStart(d)
                    .sessionRevenue(BigDecimal.ZERO)
                    .subscriptionRevenue(BigDecimal.ZERO)
                    .build());
            point.setSubscriptionRevenue(safe(point.getSubscriptionRevenue()).add(safe(amount)));
        }

        return points.values().stream()
                .peek(p -> {
                    p.setBucket(formatBucket(p.getBucketStart(), safeGroupBy));
                    p.setLabel(formatLabel(p.getBucketStart(), safeGroupBy));
                })
                .sorted(Comparator.comparing(RevenueSeriesPointDTO::getBucketStart))
                .toList();
    }

    @Override
    public List<RevenueChartPointDTO> buildTimeSeries(LocalDate from, LocalDate to) {
        return buildTimeSeries(from, to, RevenueGroupByDTO.DAY).stream()
                .map(p -> RevenueChartPointDTO.builder()
                        .bucket(p.getBucketStart())
                        .label(p.getLabel())
                        .sessionRevenue(p.getSessionRevenue())
                        .subscriptionRevenue(p.getSubscriptionRevenue())
                        .build())
                .toList();
    }

    @Override
    public List<RevenueDistributionSliceDTO> buildDistribution(LocalDate from, LocalDate to) {
        BigDecimal sessionRevenue = sumSessionRevenue(from, to);
        BigDecimal subscriptionRevenue = sumSubscriptionRevenue(from, to);
        List<RevenueDistributionSliceDTO> slices = new ArrayList<>();
        slices.add(RevenueDistributionSliceDTO.builder()
                .label("Sessions")
                .amount(sessionRevenue)
                .build());
        slices.add(RevenueDistributionSliceDTO.builder()
                .label("Tutor subscriptions")
                .amount(subscriptionRevenue)
                .build());
        return slices;
    }

    @Override
    public Page<StudentRevenueRowDTO> listStudentRevenues(RevenueTableCriteriaDTO criteria, Pageable pageable) {
        Map<String, Object> params = new HashMap<>();
        String baseSql = """
                FROM order_items oi
                JOIN orders o ON o.id = oi.order_id AND COALESCE(o.is_deleted,0)=0
                LEFT JOIN students st ON st.id = o.student_id AND COALESCE(st.is_deleted,0)=0
                LEFT JOIN sessions s ON s.id = oi.session_id AND COALESCE(s.is_deleted,0)=0
                WHERE COALESCE(oi.is_deleted,0)=0
                  AND oi.status IN (:validStatuses)
                  AND (COALESCE(s.date, DATE(oi.created_date)) BETWEEN :fromDate AND :toDate)
                  AND (:keyword IS NULL OR LOWER(o.student_id) LIKE :keyword
                       OR LOWER(st.first_name) LIKE :keyword OR LOWER(st.last_name) LIKE :keyword)
                """;
        params.put("validStatuses", mergeStatuses());
        applyDateFilter(criteria, params);
        applyKeywordFilter(criteria, params, true);

        Map<String, Object> dataParams = new HashMap<>(params);
        dataParams.put("revenueStatuses", REVENUE_ORDER_ITEM_STATUSES);
        dataParams.put("refundStatuses", REFUND_ORDER_ITEM_STATUSES);

        String dataSql = """
                SELECT o.student_id,
                       CONCAT(COALESCE(st.first_name,''),' ',COALESCE(st.last_name,'')) AS student_name,
                       SUM(CASE WHEN oi.status IN (:revenueStatuses) THEN oi.price ELSE 0 END) AS total_revenue,
                       SUM(CASE WHEN oi.status IN (:refundStatuses) THEN oi.price ELSE 0 END) AS refunded_amount,
                       COUNT(DISTINCT oi.id) AS session_count,
                       MAX(COALESCE(s.date, DATE(oi.created_date))) AS last_session
                """ + baseSql + """
                GROUP BY o.student_id, student_name
                """;
        String countSql = "SELECT COUNT(DISTINCT o.student_id) " + baseSql;

        Query dataQuery = entityManager.createNativeQuery(applySort(dataSql, pageable, "total_revenue"));
        Query countQuery = entityManager.createNativeQuery(countSql);
        setParams(dataQuery, dataParams);
        setParams(countQuery, params);
        applyPaging(dataQuery, pageable);

        @SuppressWarnings("unchecked")
        List<Object[]> rows = dataQuery.getResultList();
        List<StudentRevenueRowDTO> content = new ArrayList<>();
        for (Object[] row : rows) {
            int idx = 0;
            String studentId = (String) row[idx++];
            String studentName = (String) row[idx++];
            BigDecimal total = (BigDecimal) row[idx++];
            BigDecimal refunded = (BigDecimal) row[idx++];
            long sessionCount = ((Number) row[idx++]).longValue();
            Date lastSession = (Date) row[idx];
            content.add(StudentRevenueRowDTO.builder()
                    .studentId(studentId)
                    .studentName(studentName)
                    .totalRevenue(safe(total))
                    .refundedAmount(safe(refunded))
                    .netRevenue(safe(total).subtract(safe(refunded)))
                    .sessionCount(sessionCount)
                    .lastSessionDate(lastSession != null ? lastSession.toLocalDate() : null)
                    .build());
        }
        long totalElements = ((Number) countQuery.getSingleResult()).longValue();
        return new PageImpl<>(content, pageable, totalElements);
    }

    @Override
    public Page<TutorRevenueRowDTO> listTutorRevenues(RevenueTableCriteriaDTO criteria, Pageable pageable) {
        Map<String, Object> params = new HashMap<>();
        String baseSql = """
                FROM order_items oi
                LEFT JOIN sessions s ON s.id = oi.session_id AND COALESCE(s.is_deleted,0)=0
                LEFT JOIN tutors t ON t.id = s.tutor_id AND COALESCE(t.is_deleted,0)=0
                WHERE COALESCE(oi.is_deleted,0)=0
                  AND oi.status IN (:validStatuses)
                  AND (COALESCE(s.date, DATE(oi.created_date)) BETWEEN :fromDate AND :toDate)
                  AND (:keyword IS NULL OR LOWER(s.tutor_id) LIKE :keyword
                       OR LOWER(t.first_name) LIKE :keyword OR LOWER(t.last_name) LIKE :keyword)
                """;
        params.put("validStatuses", mergeStatuses());
        applyDateFilter(criteria, params);
        applyKeywordFilter(criteria, params, false);

        Map<String, Object> dataParams = new HashMap<>(params);
        dataParams.put("revenueStatuses", REVENUE_ORDER_ITEM_STATUSES);
        dataParams.put("refundStatuses", REFUND_ORDER_ITEM_STATUSES);

        String dataSql = """
                SELECT s.tutor_id,
                       CONCAT(COALESCE(t.first_name,''),' ',COALESCE(t.last_name,'')) AS tutor_name,
                       SUM(CASE WHEN oi.status IN (:revenueStatuses) THEN oi.price ELSE 0 END) AS total_revenue,
                       SUM(CASE WHEN oi.status IN (:refundStatuses) THEN oi.price ELSE 0 END) AS refunded_amount,
                       COUNT(DISTINCT oi.id) AS session_count,
                       MAX(COALESCE(s.date, DATE(oi.created_date))) AS last_session
                """ + baseSql + """
                GROUP BY s.tutor_id, tutor_name
                """;
        String countSql = "SELECT COUNT(DISTINCT s.tutor_id) " + baseSql;

        Query dataQuery = entityManager.createNativeQuery(applySort(dataSql, pageable, "total_revenue"));
        Query countQuery = entityManager.createNativeQuery(countSql);
        setParams(dataQuery, dataParams);
        setParams(countQuery, params);
        applyPaging(dataQuery, pageable);

        @SuppressWarnings("unchecked")
        List<Object[]> rows = dataQuery.getResultList();
        List<TutorRevenueRowDTO> content = new ArrayList<>();
        for (Object[] row : rows) {
            int idx = 0;
            String tutorId = (String) row[idx++];
            String tutorName = (String) row[idx++];
            BigDecimal total = (BigDecimal) row[idx++];
            BigDecimal refunded = (BigDecimal) row[idx++];
            long sessionCount = ((Number) row[idx++]).longValue();
            Date lastSession = (Date) row[idx];
            content.add(TutorRevenueRowDTO.builder()
                    .tutorId(tutorId)
                    .tutorName(tutorName)
                    .totalRevenue(safe(total))
                    .refundedAmount(safe(refunded))
                    .netRevenue(safe(total).subtract(safe(refunded)))
                    .completedSessions(sessionCount)
                    .lastSessionDate(lastSession != null ? lastSession.toLocalDate() : null)
                    .build());
        }
        long totalElements = ((Number) countQuery.getSingleResult()).longValue();
        return new PageImpl<>(content, pageable, totalElements);
    }

    @Override
    public Page<PackageRevenueRowDTO> listPackageRevenues(RevenueTableCriteriaDTO criteria, Pageable pageable) {
        Map<String, Object> params = new HashMap<>();
        String baseSql = """
                FROM transactions tr
                LEFT JOIN tutor_subscriptions ts ON ts.id = tr.entity_id AND COALESCE(ts.is_deleted,0)=0
                LEFT JOIN subscription_plans sp ON sp.id = ts.plan_id AND COALESCE(sp.is_deleted,0)=0
                WHERE COALESCE(tr.is_deleted,0)=0
                  AND tr.entity_type = 'TUTOR_SUBSCRIPTION'
                  AND tr.status = 'SUCCESS'
                  AND DATE(tr.created_date) BETWEEN :fromDate AND :toDate
                  AND (:keyword IS NULL OR LOWER(sp.name) LIKE :keyword OR LOWER(sp.code) LIKE :keyword)
                """;
        applyDateFilter(criteria, params);
        applyKeywordFilter(criteria, params, false);

        String dataSql = """
                SELECT ts.plan_id,
                       COALESCE(sp.name, 'N/A') AS plan_name,
                       COUNT(*) AS purchase_count,
                       SUM(tr.amount) AS revenue,
                       MAX(tr.created_date) AS last_purchase
                """ + baseSql + """
                GROUP BY ts.plan_id, plan_name
                """;
        String countSql = "SELECT COUNT(DISTINCT ts.plan_id) " + baseSql;

        Query dataQuery = entityManager.createNativeQuery(applySort(dataSql, pageable, "revenue"));
        Query countQuery = entityManager.createNativeQuery(countSql);
        setParams(dataQuery, params);
        setParams(countQuery, params);
        applyPaging(dataQuery, pageable);

        @SuppressWarnings("unchecked")
        List<Object[]> rows = dataQuery.getResultList();
        List<PackageRevenueRowDTO> content = new ArrayList<>();
        for (Object[] row : rows) {
            int idx = 0;
            String planId = (String) row[idx++];
            String planName = (String) row[idx++];
            long purchaseCount = ((Number) row[idx++]).longValue();
            BigDecimal revenue = (BigDecimal) row[idx++];
            Timestamp lastPurchase = (Timestamp) row[idx];
            content.add(PackageRevenueRowDTO.builder()
                    .planId(planId)
                    .planName(planName)
                    .purchaseCount(purchaseCount)
                    .totalRevenue(safe(revenue))
                    .lastPurchaseAt(lastPurchase != null ? lastPurchase.toLocalDateTime() : null)
                    .build());
        }
        long totalElements = ((Number) countQuery.getSingleResult()).longValue();
        return new PageImpl<>(content, pageable, totalElements);
    }

    @Override
    public Page<SessionRevenueRowDTO> listSessionRevenues(RevenueTableCriteriaDTO criteria, Pageable pageable) {
        Map<String, Object> params = new HashMap<>();
        String baseSql = """
                FROM sessions s
                LEFT JOIN tutors t ON t.id = s.tutor_id AND COALESCE(t.is_deleted,0)=0
                LEFT JOIN order_items oi ON oi.session_id = s.id AND COALESCE(oi.is_deleted,0)=0
                LEFT JOIN orders o ON o.id = oi.order_id AND COALESCE(o.is_deleted,0)=0
                LEFT JOIN students st ON st.id = o.student_id AND COALESCE(st.is_deleted,0)=0
                WHERE COALESCE(s.is_deleted,0)=0
                  AND (s.date BETWEEN :fromDate AND :toDate)
                  AND (:keyword IS NULL OR LOWER(s.name) LIKE :keyword
                       OR LOWER(t.first_name) LIKE :keyword OR LOWER(t.last_name) LIKE :keyword
                       OR LOWER(st.first_name) LIKE :keyword OR LOWER(st.last_name) LIKE :keyword)
                """;
        applyDateFilter(criteria, params);
        applyKeywordFilter(criteria, params, false);

        String dataSql = """
                SELECT s.id,
                       s.name,
                       s.date,
                       s.start_hour,
                       s.end_hour,
                       s.tutor_id,
                       CONCAT(COALESCE(t.first_name,''),' ',COALESCE(t.last_name,'')) AS tutor_name,
                       o.student_id,
                       CONCAT(COALESCE(st.first_name,''),' ',COALESCE(st.last_name,'')) AS student_name,
                       s.price,
                       s.status,
                       o.status AS order_status,
                       oi.status AS payment_status
                """ + baseSql + """
                """;
        String countSql = "SELECT COUNT(DISTINCT s.id) " + baseSql;

        Query dataQuery = entityManager.createNativeQuery(applySort(dataSql, pageable, "s.date"));
        Query countQuery = entityManager.createNativeQuery(countSql);
        setParams(dataQuery, params);
        setParams(countQuery, params);
        applyPaging(dataQuery, pageable);

        @SuppressWarnings("unchecked")
        List<Object[]> rows = dataQuery.getResultList();
        List<SessionRevenueRowDTO> content = new ArrayList<>();
        for (Object[] row : rows) {
            int idx = 0;
            String id = (String) row[idx++];
            String name = (String) row[idx++];
            Date date = (Date) row[idx++];
            java.sql.Time start = (java.sql.Time) row[idx++];
            java.sql.Time end = (java.sql.Time) row[idx++];
            String tutorId = (String) row[idx++];
            String tutorName = (String) row[idx++];
            String studentId = (String) row[idx++];
            String studentName = (String) row[idx++];
            BigDecimal price = (BigDecimal) row[idx++];
            String status = row[idx] != null ? row[idx].toString() : null;
            idx++;
            String orderStatus = row[idx] != null ? row[idx].toString() : null;
            idx++;
            String paymentStatus = row[idx] != null ? row[idx].toString() : null;
            content.add(SessionRevenueRowDTO.builder()
                    .sessionId(id)
                    .sessionName(name)
                    .date(date != null ? date.toLocalDate() : null)
                    .startHour(start != null ? start.toLocalTime() : null)
                    .endHour(end != null ? end.toLocalTime() : null)
                    .tutorId(tutorId)
                    .tutorName(tutorName)
                    .studentId(studentId)
                    .studentName(studentName)
                    .price(price)
                    .status(status)
                    .orderStatus(orderStatus)
                    .paymentStatus(paymentStatus)
                    .build());
        }
        long totalElements = ((Number) countQuery.getSingleResult()).longValue();
        return new PageImpl<>(content, pageable, totalElements);
    }

    private List<?> querySessionTimeSeries(LocalDate from, LocalDate to) {
        String sql = """
                SELECT COALESCE(s.date, DATE(oi.created_date)) AS bucket,
                       SUM(CASE WHEN oi.status IN (:revenueStatuses) THEN oi.price ELSE 0 END) AS completed_amount,
                       SUM(CASE WHEN oi.status IN (:refundStatuses) THEN oi.price ELSE 0 END) AS refunded_amount
                FROM order_items oi
                LEFT JOIN sessions s ON s.id = oi.session_id AND COALESCE(s.is_deleted,0)=0
                WHERE COALESCE(oi.is_deleted,0)=0
                  AND oi.status IN (:validStatuses)
                  AND (COALESCE(s.date, DATE(oi.created_date)) BETWEEN :fromDate AND :toDate)
                GROUP BY bucket
                """;
        Query query = entityManager.createNativeQuery(sql);
        query.setParameter("revenueStatuses", REVENUE_ORDER_ITEM_STATUSES);
        query.setParameter("refundStatuses", REFUND_ORDER_ITEM_STATUSES);
        query.setParameter("validStatuses", mergeStatuses());
        query.setParameter("fromDate", Date.valueOf(from));
        query.setParameter("toDate", Date.valueOf(to));
        return query.getResultList();
    }

    private List<?> querySubscriptionTimeSeries(LocalDate from, LocalDate to) {
        String sql = """
                SELECT DATE(tr.created_date) AS bucket,
                       SUM(tr.amount) AS revenue
                FROM transactions tr
                WHERE COALESCE(tr.is_deleted,0)=0
                  AND tr.entity_type = 'TUTOR_SUBSCRIPTION'
                  AND tr.status = 'SUCCESS'
                  AND DATE(tr.created_date) BETWEEN :fromDate AND :toDate
                GROUP BY bucket
                """;
        Query query = entityManager.createNativeQuery(sql);
        query.setParameter("fromDate", Date.valueOf(from));
        query.setParameter("toDate", Date.valueOf(to));
        return query.getResultList();
    }

    private BigDecimal sumSessionRevenue(LocalDate from, LocalDate to) {
        String sql = """
                SELECT COALESCE(SUM(oi.price),0)
                FROM order_items oi
                LEFT JOIN sessions s ON s.id = oi.session_id AND COALESCE(s.is_deleted,0)=0
                WHERE COALESCE(oi.is_deleted,0)=0
                  AND oi.status IN (:statuses)
                  AND (COALESCE(s.date, DATE(oi.created_date)) BETWEEN :fromDate AND :toDate)
                """;
        Query revenueQuery = entityManager.createNativeQuery(sql);
        revenueQuery.setParameter("statuses", REVENUE_ORDER_ITEM_STATUSES);
        revenueQuery.setParameter("fromDate", Date.valueOf(from));
        revenueQuery.setParameter("toDate", Date.valueOf(to));
        BigDecimal completed = (BigDecimal) revenueQuery.getSingleResult();

        Query refundQuery = entityManager.createNativeQuery(sql);
        refundQuery.setParameter("statuses", REFUND_ORDER_ITEM_STATUSES);
        refundQuery.setParameter("fromDate", Date.valueOf(from));
        refundQuery.setParameter("toDate", Date.valueOf(to));
        BigDecimal refunded = (BigDecimal) refundQuery.getSingleResult();
        return safe(completed).subtract(safe(refunded));
    }

    private BigDecimal sumSubscriptionRevenue(LocalDate from, LocalDate to) {
        String sql = """
                SELECT COALESCE(SUM(tr.amount),0)
                FROM transactions tr
                WHERE COALESCE(tr.is_deleted,0)=0
                  AND tr.entity_type = 'TUTOR_SUBSCRIPTION'
                  AND tr.status = 'SUCCESS'
                  AND DATE(tr.created_date) BETWEEN :fromDate AND :toDate
                """;
        Query query = entityManager.createNativeQuery(sql);
        query.setParameter("fromDate", Date.valueOf(from));
        query.setParameter("toDate", Date.valueOf(to));
        BigDecimal result = (BigDecimal) query.getSingleResult();
        return safe(result);
    }

    private long countOrders(LocalDate from, LocalDate to) {
        String sql = """
                SELECT COUNT(1)
                FROM orders o
                WHERE COALESCE(o.is_deleted,0)=0
                  AND DATE(o.created_date) BETWEEN :fromDate AND :toDate
                """;
        Query query = entityManager.createNativeQuery(sql);
        query.setParameter("fromDate", Date.valueOf(from));
        query.setParameter("toDate", Date.valueOf(to));
        return ((Number) query.getSingleResult()).longValue();
    }

    private long countSubscriptionTransactions(LocalDate from, LocalDate to) {
        String sql = """
                SELECT COUNT(1)
                FROM transactions tr
                WHERE COALESCE(tr.is_deleted,0)=0
                  AND tr.entity_type = 'TUTOR_SUBSCRIPTION'
                  AND tr.status = 'SUCCESS'
                  AND DATE(tr.created_date) BETWEEN :fromDate AND :toDate
                """;
        Query query = entityManager.createNativeQuery(sql);
        query.setParameter("fromDate", Date.valueOf(from));
        query.setParameter("toDate", Date.valueOf(to));
        return ((Number) query.getSingleResult()).longValue();
    }

    private void applyPaging(Query query, Pageable pageable) {
        if (pageable == null) {
            return;
        }
        query.setFirstResult((int) pageable.getOffset());
        query.setMaxResults(pageable.getPageSize());
    }

    private void setParams(Query query, Map<String, Object> params) {
        params.forEach(query::setParameter);
    }

    private void applyDateFilter(RevenueTableCriteriaDTO criteria, Map<String, Object> params) {
        LocalDate from = criteria != null && criteria.getFrom() != null ? criteria.getFrom() : LocalDate.now().minusMonths(1);
        LocalDate to = criteria != null && criteria.getTo() != null ? criteria.getTo() : LocalDate.now();
        params.put("fromDate", Date.valueOf(from));
        params.put("toDate", Date.valueOf(to));
    }

    private void applyKeywordFilter(RevenueTableCriteriaDTO criteria, Map<String, Object> params, boolean includeStudent) {
        String keyword = (criteria != null && StringUtils.hasText(criteria.getKeyword()))
                ? "%" + criteria.getKeyword().trim().toLowerCase() + "%"
                : null;
        params.put("keyword", keyword);
    }

    private String applySort(String sql, Pageable pageable, String defaultField) {
        if (pageable == null || pageable.getSort().isUnsorted()) {
            return sql + " ORDER BY " + defaultField + " DESC";
        }
        List<String> parts = new ArrayList<>();
        for (Sort.Order order : pageable.getSort()) {
            String column = switch (order.getProperty()) {
                case "netRevenue" -> "total_revenue - COALESCE(refunded_amount,0)";
                case "totalRevenue" -> "total_revenue";
                case "sessionCount" -> "session_count";
                case "completedSessions" -> "session_count";
                case "purchaseCount" -> "purchase_count";
                case "lastSession" -> "last_session";
                case "lastPurchaseAt" -> "last_purchase";
                case "revenue" -> "revenue";
                case "date" -> "s.date";
                case "price" -> "s.price";
                default -> defaultField;
            };
            parts.add(column + " " + (order.isAscending() ? "ASC" : "DESC"));
        }
        return sql + " ORDER BY " + String.join(", ", parts);
    }

    private List<String> mergeStatuses() {
        List<String> statuses = new ArrayList<>();
        statuses.addAll(REVENUE_ORDER_ITEM_STATUSES);
        statuses.addAll(REFUND_ORDER_ITEM_STATUSES);
        return statuses;
    }

    private BigDecimal safe(BigDecimal value) {
        return value == null ? BigDecimal.ZERO : value;
    }

    private String buildBucketExpression(String field, RevenueGroupByDTO groupBy) {
        return switch (groupBy) {
            case DAY -> field;
            case WEEK -> "DATE_SUB(" + field + ", INTERVAL WEEKDAY(" + field + ") DAY)";
            case MONTH -> "STR_TO_DATE(DATE_FORMAT(" + field + ", '%Y-%m-01'), '%Y-%m-%d')";
            case QUARTER -> "STR_TO_DATE(CONCAT(YEAR(" + field + "), '-', LPAD(((QUARTER(" + field + ") - 1) * 3 + 1),2,'0'), '-01'), '%Y-%m-%d')";
            case YEAR -> "STR_TO_DATE(CONCAT(YEAR(" + field + "), '-01-01'), '%Y-%m-%d')";
        };
    }

    private String formatBucket(LocalDate bucket, RevenueGroupByDTO groupBy) {
        return switch (groupBy) {
            case DAY -> bucket.toString();
            case WEEK -> bucket.toString();
            case MONTH -> bucket.format(DateTimeFormatter.ofPattern("yyyy-MM"));
            case QUARTER -> bucket.getYear() + "-Q" + ((bucket.getMonthValue() - 1) / 3 + 1);
            case YEAR -> String.valueOf(bucket.getYear());
        };
    }

    private String formatLabel(LocalDate bucket, RevenueGroupByDTO groupBy) {
        return switch (groupBy) {
            case DAY -> bucket.format(DateTimeFormatter.ofPattern("dd MMM"));
            case WEEK -> "Tuần " + bucket.format(DateTimeFormatter.ofPattern("w/yyyy"));
            case MONTH -> bucket.format(DateTimeFormatter.ofPattern("MMM yyyy"));
            case QUARTER -> "Q" + ((bucket.getMonthValue() - 1) / 3 + 1) + " " + bucket.getYear();
            case YEAR -> String.valueOf(bucket.getYear());
        };
    }
}
