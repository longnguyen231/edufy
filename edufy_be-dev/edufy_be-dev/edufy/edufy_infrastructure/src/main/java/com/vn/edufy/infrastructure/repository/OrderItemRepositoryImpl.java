package com.vn.edufy.infrastructure.repository;

import com.vn.edufy.business.domain.OrderItem;
import com.vn.edufy.business.dto.orderitem.OrderItemFilterDTO;
import com.vn.edufy.business.dto.session.SessionHoldInfo;
import com.vn.edufy.business.repository.OrderItemRepository;
import com.vn.edufy.common.enums.orderitem.Status;
import com.vn.edufy.infrastructure.entity.OrderItemSql;
import com.vn.edufy.infrastructure.jpa.OrderItemRepositorySql;
import com.vn.edufy.infrastructure.mapper.OrderItemSqlMapper;
import com.vn.edufy.infrastructure.specification.OrderItemSpecification;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.Set;

@Repository
@RequiredArgsConstructor
@Slf4j
public class OrderItemRepositoryImpl implements OrderItemRepository {
    private final OrderItemRepositorySql orderItemRepositorySql;
    private final OrderItemSqlMapper orderItemSqlMapper;
    @PersistenceContext
    private EntityManager entityManager;

    @Override
    public void saveAll(List<OrderItem> orderItems) {
        List<OrderItemSql> entities = orderItems.stream()
                .map(orderItemSqlMapper::to)
                .toList();
        orderItemRepositorySql.saveAll(entities);
    }

    @Override
    public void save(OrderItem orderItem) {
        orderItemRepositorySql.save(orderItemSqlMapper.to(orderItem));
    }

    @Override
    public Optional<String> findStudentIdBySessionId(String sessionId) {
        return orderItemRepositorySql.findStudentIdBySessionId(sessionId);
    }

    @Override
    public List<OrderItem> findOrderItemByOrderId(String orderId) {
        return orderItemRepositorySql.findByOrderId(orderId)
                .stream().map(orderItemSqlMapper::from).toList();
    }

    @Override
    public Optional<OrderItem> findOrderItemBySessionId(String sessionId, String createdBy) {
        return orderItemRepositorySql.findOrderItemBySessionId(sessionId, createdBy)
                .map(orderItemSqlMapper::from);
    }

    @Override
    public Optional<OrderItem> findOrderItemById(String id) {
        return orderItemRepositorySql.findOrderItemById(id)
                .map(orderItemSqlMapper::from);
    }

    @Override
    public void updateOrderItemStatus(String id, Status status) {
        orderItemRepositorySql.updateOrderItemStatus(id, status);
    }

    @Override
    public Page<OrderItem> findOrderItems(Pageable pageable, OrderItemFilterDTO filter) {
        Specification<OrderItemSql> spec = OrderItemSpecification.buildSpecification(filter);
        return orderItemRepositorySql.findAll(spec, pageable)
                .map(orderItemSqlMapper::from);
    }

    @Override
    public Page<OrderItem> findOrderItemsByStudent(Pageable pageable, OrderItemFilterDTO filter, String studentId) {
        Specification<OrderItemSql> spec = OrderItemSpecification.buildSpecificationForStudent(filter, studentId);
        return orderItemRepositorySql.findAll(spec, pageable)
                .map(orderItemSqlMapper::from);
    }

    @Override
    public List<SessionHoldInfo> findActiveSessionHolds(Set<String> sessionIds, Instant now) {
        return orderItemRepositorySql.findActiveSessionHolds(sessionIds, now);
    }

    @Override
    public void updateStatusByOrderIds(Set<String> orderIds, Status status) {
        orderItemRepositorySql.updateStatusByOrderIds(orderIds, status);
    }

    @Override
    public List<OrderItem> findLatestOrderItemsBySessionIdsAndCreatedBy(Set<String> sessionIds, String createdBy) {
        return orderItemRepositorySql.findLatestOrderItemsBySessionIdsAndCreatedBy(sessionIds, createdBy)
                .stream().map(orderItemSqlMapper::from).toList();
    }
    @Override
    public Optional<OrderItem> findTopBySessionIdAndCreatedBy(String sessionId, String createdBy) {
        return orderItemRepositorySql.findTop1BySessionIdAndCreatedByAndIsDeletedFalseOrderByCreatedDateDesc(sessionId, createdBy)
                .map(orderItemSqlMapper::from);
    }

    @Override
    public BigDecimal sumPriceByStatusesAndSessionDateRange(Set<Status> statuses, LocalDate from, LocalDate to) {
        if (statuses == null || statuses.isEmpty() || from == null || to == null) {
            return BigDecimal.ZERO;
        }
        try {
            String sql = """
                    SELECT COALESCE(SUM(oi.price), 0)
                    FROM order_items oi
                    JOIN sessions s ON s.id = oi.session_id
                    WHERE COALESCE(oi.is_deleted, 0) = 0
                      AND COALESCE(s.is_deleted, 0) = 0
                      AND oi.status IN (:statuses)
                      AND (
                            (s.date IS NOT NULL AND s.date BETWEEN :from_date AND :to_date)
                            OR (s.date IS NULL AND oi.created_date BETWEEN :from_ts AND :to_ts)
                      )
                    """;
            List<String> statusNames = statuses.stream().map(Status::name).toList();
            var query = entityManager.createNativeQuery(sql)
                    .setParameter("statuses", statusNames)
                    .setParameter("from_date", java.sql.Date.valueOf(from))
                    .setParameter("to_date", java.sql.Date.valueOf(to))
                    .setParameter("from_ts", java.sql.Timestamp.valueOf(from.atStartOfDay()))
                    .setParameter("to_ts", java.sql.Timestamp.valueOf(to.atTime(23, 59, 59)));
            Number result = (Number) query.getSingleResult();
            return result == null ? BigDecimal.ZERO : new BigDecimal(result.toString());
        } catch (Exception ex) {
            log.warn("Fallback to JPA sumPrice due to error: {}", ex.getMessage(), ex);
            return orderItemRepositorySql.sumPriceByStatusesAndSessionDateRange(statuses, from, to);
        }
    }

    @Override
    public List<OrderItem> findBySessionId(String sessionId) {
        return orderItemRepositorySql.findBySessionId(sessionId)
                .stream()
                .map(orderItemSqlMapper::from)
                .toList();
    }

    public List<String> findLatestStudentIdsBySessionIds(List<String> sessionIds) {
        return orderItemRepositorySql.findLatestStudentIdsBySessionIds(sessionIds);
    }
}
