package com.vn.edufy.infrastructure.jpa;

import com.vn.edufy.business.dto.session.SessionHoldInfo;
import com.vn.edufy.common.enums.orderitem.Status;
import com.vn.edufy.infrastructure.entity.OrderItemSql;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.math.BigDecimal;
import java.util.Optional;
import java.util.Set;

public interface OrderItemRepositorySql extends JpaRepository<OrderItemSql, String>, JpaSpecificationExecutor<OrderItemSql> {
    @Query(value = """
    SELECT o.student_id
    FROM order_items oi
    JOIN orders o ON oi.order_id = o.id
    WHERE oi.session_id = :sessionId
    ORDER BY oi.created_date DESC
    LIMIT 1
""", nativeQuery = true)
    Optional<String> findStudentIdBySessionId(@Param("sessionId") String sessionId);

    @Query("SELECT oi FROM OrderItemSql oi WHERE oi.orderId = :orderId AND oi.isDeleted = false")
    List<OrderItemSql> findByOrderId(@Param("orderId") String orderId);

    @Query("""
    SELECT oi\s
    FROM OrderItemSql oi\s
    WHERE oi.sessionId = :sessionId\s
      AND oi.isDeleted = false\s
      AND oi.createdBy = :createdBy
      AND oi.status = 'COMPLETED'
""")
    Optional<OrderItemSql> findOrderItemBySessionId(@Param("sessionId") String sessionId, @Param("createdBy") String createBy);

    @Query("SELECT oi FROM OrderItemSql oi WHERE oi.id = :id AND oi.isDeleted = false")
    Optional<OrderItemSql> findOrderItemById(@Param("id") String id);

    @Modifying(clearAutomatically = true)
    @Query("UPDATE OrderItemSql oi SET oi.status = :status WHERE oi.id = :id")
    void updateOrderItemStatus(@Param("id") String id, @Param("status") Status status);

    @Query("""
        SELECT DISTINCT new com.vn.edufy.business.dto.session.SessionHoldInfo(
            oi.sessionId,
            o.studentId,
            tx.expiresAt,
            tx.id
        )
        FROM OrderItemSql oi
        JOIN OrderSql o ON o.id = oi.orderId
        JOIN TransactionSql tx ON tx.entityId = o.id
        WHERE oi.sessionId IN :sessionIds
          AND oi.isDeleted = false
          AND o.isDeleted = false
          AND tx.isDeleted = false
          AND oi.status = 'PENDING'
          AND o.status = 'PENDING'
          AND tx.status = 'PENDING'
          AND tx.entityType = com.vn.edufy.common.enums.transaction.EntityType.ORDER
          AND tx.expiresAt > :now
    """)
    List<SessionHoldInfo> findActiveSessionHolds(@Param("sessionIds") Set<String> sessionIds,
                                                 @Param("now") Instant now);

    @Modifying
    @Query("""
    UPDATE OrderItemSql i
    SET i.status = :status
    WHERE i.orderId IN :orderIds
      AND i.status = 'PENDING'
""")
    void updateStatusByOrderIds(@Param("orderIds") Set<String> orderIds,
                               @Param("status") Status status);

    @Query("""
    SELECT oi FROM OrderItemSql oi
    WHERE oi.sessionId IN :sessionIds
      AND oi.isDeleted = false
      AND oi.createdBy = :createdBy
      AND oi.status = 'REFUNDED'
      AND oi.createdDate = (
          SELECT MAX(oi2.createdDate)
          FROM OrderItemSql oi2
          WHERE oi2.sessionId = oi.sessionId
            AND oi2.createdBy = oi.createdBy
            AND oi2.isDeleted = false
      )
""")
    List<OrderItemSql> findLatestOrderItemsBySessionIdsAndCreatedBy(
            @Param("sessionIds") Set<String> sessionIds,
            @Param("createdBy") String createdBy);

    Optional<OrderItemSql> findTop1BySessionIdAndCreatedByAndIsDeletedFalseOrderByCreatedDateDesc(
            String sessionId,
            String createdBy
    );

    @Query("""
        SELECT COALESCE(SUM(oi.price), 0)
        FROM OrderItemSql oi
        JOIN SessionSql s ON s.id = oi.sessionId
        WHERE COALESCE(oi.isDeleted, false) = false
          AND COALESCE(s.isDeleted, false) = false
          AND oi.status IN :statuses
          AND s.date BETWEEN :from AND :to
    """)
    BigDecimal sumPriceByStatusesAndSessionDateRange(@Param("statuses") Set<Status> statuses,
                                                     @Param("from") LocalDate from,
                                                     @Param("to") LocalDate to);

    @Query("""
        SELECT oi FROM OrderItemSql oi
        WHERE oi.sessionId = :sessionId
          AND COALESCE(oi.isDeleted, false) = false
        ORDER BY oi.createdDate DESC
    """)
    List<OrderItemSql> findBySessionId(@Param("sessionId") String sessionId);


    @Query(value = """
    SELECT DISTINCT o.student_id
    FROM (
        SELECT oi.session_id, oi.order_id,
               ROW_NUMBER() OVER (
                   PARTITION BY oi.session_id
                   ORDER BY oi.created_date DESC, oi.id DESC
               ) AS rn
        FROM order_items oi
        WHERE oi.session_id IN (:sessionIds)
          AND COALESCE(oi.is_deleted, false) = false
    ) x
    JOIN orders o ON o.id = x.order_id
    WHERE x.rn = 1
      AND COALESCE(o.is_deleted, false) = false
""", nativeQuery = true)
    List<String> findLatestStudentIdsBySessionIds(@Param("sessionIds") List<String> sessionIds);
}
