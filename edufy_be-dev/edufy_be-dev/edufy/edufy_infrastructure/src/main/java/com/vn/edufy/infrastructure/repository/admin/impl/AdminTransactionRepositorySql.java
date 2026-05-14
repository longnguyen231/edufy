package com.vn.edufy.infrastructure.repository.admin.impl;

import com.vn.edufy.business.dto.admin.criteria.AdminTransactionSearchCriteriaDTO;
import com.vn.edufy.business.repository.admin.AdminTransactionReadRepository;
import com.vn.edufy.business.repository.admin.model.AdminTransactionReadModel;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import jakarta.persistence.Query;
import java.math.BigDecimal;
import java.sql.Timestamp;
import java.time.LocalDateTime;
import java.util.Arrays;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Repository;
import org.springframework.util.CollectionUtils;
import org.springframework.util.StringUtils;

@Repository
public class AdminTransactionRepositorySql implements AdminTransactionReadRepository {

    @PersistenceContext
    private EntityManager entityManager;

    @Override
    public Page<AdminTransactionReadModel> searchTransactions(AdminTransactionSearchCriteriaDTO criteria, Pageable pageable) {
        StringBuilder dataSql = new StringBuilder("""
                SELECT tr.id,
                       tr.transaction_code,
                       tr.entity_id,
                       tr.entity_type,
                       tr.amount,
                       tr.status,
                       tr.created_date,
                       tr.expires_at
                FROM transactions tr
                WHERE COALESCE(tr.is_deleted,0)=0
                """);
        Map<String, Object> params = new HashMap<>();
        appendFilters(criteria, dataSql, params);
        dataSql.append(buildOrderClause(pageable));

        StringBuilder countSql = new StringBuilder("""
                SELECT COUNT(1)
                FROM transactions tr
                WHERE COALESCE(tr.is_deleted,0)=0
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

        List<AdminTransactionReadModel> content = mapTransactionRows(dataQuery.getResultList());
        Number total = (Number) countQuery.getSingleResult();
        return new PageImpl<>(content, pageable, total.longValue());
    }

    @Override
    public AdminTransactionReadModel getDetail(String id) {
        String sql = """
                SELECT tr.id,
                       tr.transaction_code,
                       tr.entity_id,
                       tr.entity_type,
                       tr.amount,
                       tr.status,
                       tr.created_date,
                       tr.expires_at,
                       NULL AS note,
                       NULL AS payer_name,
                       NULL AS payer_email,
                       NULL AS payer_phone,
                       NULL AS beneficiary_name,
                       NULL AS beneficiary_account
                FROM transactions tr
                WHERE COALESCE(tr.is_deleted,0)=0 AND tr.id = :id
                """;
        Query query = entityManager.createNativeQuery(sql);
        query.setParameter("id", id);
        List<?> rows = query.getResultList();
        List<AdminTransactionReadModel> mapped = mapTransactionRows(rows);
        return mapped.isEmpty() ? null : mapped.get(0);
    }

    @Override
    public void updateStatus(String id, String status, String note) {
        String sql = """
                UPDATE transactions
                SET status = :status,
                    note = COALESCE(:note, note),
                    last_modified_date = CURRENT_TIMESTAMP
                WHERE id = :id AND COALESCE(is_deleted,0)=0
                """;
        entityManager.createNativeQuery(sql)
                .setParameter("status", status)
                .setParameter("note", note)
                .setParameter("id", id)
                .executeUpdate();
    }

    private void appendFilters(AdminTransactionSearchCriteriaDTO criteria, StringBuilder sql, Map<String, Object> params) {
        if (criteria == null) {
            return;
        }
        if (StringUtils.hasText(criteria.getKeyword())) {
            sql.append(" AND LOWER(tr.transaction_code) LIKE :keyword");
            params.put("keyword", "%" + criteria.getKeyword().toLowerCase().trim() + "%");
        }
        if (!CollectionUtils.isEmpty(criteria.getStatuses())) {
            sql.append(" AND tr.status IN :statuses");
            params.put("statuses", criteria.getStatuses());
        }
        if (StringUtils.hasText(criteria.getEntityType())) {
            String entityType = criteria.getEntityType().trim().toUpperCase();
            if (entityType.contains(",")) {
                List<String> types = Arrays.stream(entityType.split(","))
                        .map(String::trim)
                        .filter(StringUtils::hasText)
                        .map(String::toUpperCase)
                        .toList();
                sql.append(" AND UPPER(tr.entity_type) IN :entityTypes");
                params.put("entityTypes", types);
            } else if ("ORDER".equals(entityType)) {
                sql.append(" AND UPPER(tr.entity_type) LIKE :entityTypeLike");
                params.put("entityTypeLike", "ORDER%");
            } else {
                sql.append(" AND UPPER(tr.entity_type) = :entityType");
                params.put("entityType", entityType);
            }
        }
        if (StringUtils.hasText(criteria.getEntityId())) {
            sql.append(" AND tr.entity_id = :entityId");
            params.put("entityId", criteria.getEntityId());
        }
        if (criteria.getAmountFrom() != null) {
            sql.append(" AND tr.amount >= :amountFrom");
            params.put("amountFrom", criteria.getAmountFrom());
        }
        if (criteria.getAmountTo() != null) {
            sql.append(" AND tr.amount <= :amountTo");
            params.put("amountTo", criteria.getAmountTo());
        }
        if (criteria.getCreatedFrom() != null) {
            sql.append(" AND tr.created_date >= :createdFrom");
            params.put("createdFrom", criteria.getCreatedFrom());
        }
        if (criteria.getCreatedTo() != null) {
            sql.append(" AND tr.created_date <= :createdTo");
            params.put("createdTo", criteria.getCreatedTo());
        }
    }

    private String buildOrderClause(Pageable pageable) {
        if (pageable == null || pageable.getSort().isUnsorted()) {
            return " ORDER BY tr.created_date DESC";
        }
        List<String> orderParts = new ArrayList<>();
        pageable.getSort().forEach(order -> {
            String property = order.getProperty();
            String direction = order.isAscending() ? "ASC" : "DESC";
            switch (property) {
                case "amount" -> orderParts.add("tr.amount " + direction);
                case "createdDate" -> orderParts.add("tr.created_date " + direction);
                case "expiresAt" -> orderParts.add("tr.expires_at " + direction);
                default -> orderParts.add("tr.created_date DESC");
            }
        });
        return " ORDER BY " + String.join(", ", orderParts);
    }

    @SuppressWarnings("unchecked")
    private List<AdminTransactionReadModel> mapTransactionRows(List<?> rows) {
        List<AdminTransactionReadModel> result = new ArrayList<>();
        for (Object obj : rows) {
            Object[] row = (Object[]) obj;
            String id = asString(row, 0);
            String code = asString(row, 1);
            String entityId = asString(row, 2);
            String entityType = asString(row, 3);
            BigDecimal amount = asBigDecimal(row, 4);
            String status = asString(row, 5);
            LocalDateTime created = asTimestamp(row, 6);
            LocalDateTime expiresAt = asTimestamp(row, 7);
            String note = asString(row, 8);
            String payerName = asString(row, 9);
            String payerEmail = asString(row, 10);
            String payerPhone = asString(row, 11);
            String beneficiaryName = asString(row, 12);
            String beneficiaryAccount = asString(row, 13);

            result.add(AdminTransactionReadModel.builder()
                    .id(id)
                    .transactionCode(code)
                    .entityId(entityId)
                    .entityType(entityType)
                    .amount(amount)
                    .status(status)
                    .createdDate(created)
                    .expiresAt(expiresAt)
                    .note(note)
                    .payerName(payerName)
                    .payerEmail(payerEmail)
                    .payerPhone(payerPhone)
                    .beneficiaryName(beneficiaryName)
                    .beneficiaryAccount(beneficiaryAccount)
                    .build());
        }
        return result;
    }

    private String asString(Object[] row, int idx) {
        if (idx >= row.length) {
            return null;
        }
        Object value = row[idx];
        return value != null ? value.toString() : null;
    }

    private BigDecimal asBigDecimal(Object[] row, int idx) {
        if (idx >= row.length || row[idx] == null) {
            return null;
        }
        Object value = row[idx];
        if (value instanceof BigDecimal bd) {
            return bd;
        }
        if (value instanceof Number number) {
            return BigDecimal.valueOf(number.doubleValue());
        }
        try {
            return new BigDecimal(value.toString());
        } catch (NumberFormatException ex) {
            return null;
        }
    }

    private LocalDateTime asTimestamp(Object[] row, int idx) {
        if (idx >= row.length || row[idx] == null) {
            return null;
        }
        Object value = row[idx];
        if (value instanceof Timestamp ts) {
            return ts.toLocalDateTime();
        }
        if (value instanceof java.util.Date date) {
            return new Timestamp(date.getTime()).toLocalDateTime();
        }
        return null;
    }
}
