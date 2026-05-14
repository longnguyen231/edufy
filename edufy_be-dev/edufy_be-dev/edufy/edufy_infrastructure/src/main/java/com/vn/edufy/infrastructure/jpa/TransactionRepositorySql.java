package com.vn.edufy.infrastructure.jpa;

import com.vn.edufy.common.enums.transaction.EntityType;
import com.vn.edufy.common.enums.transaction.Status;
import com.vn.edufy.infrastructure.entity.TransactionSql;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.Set;

import static jakarta.persistence.LockModeType.PESSIMISTIC_WRITE;

public interface TransactionRepositorySql extends JpaRepository<TransactionSql, String> {
    Optional<TransactionSql> getTransactionSqlByTransactionCode(String transactionCode);

    @Query("""
        select tx from TransactionSql tx
            where tx.entityId = :tutorSubscriptionId
              and tx.status = 'PENDING'
                  AND tx.isDeleted = false
    """)
    Optional<TransactionSql> findPendingTransactionSqlByTutorSubscriptionId(String tutorSubscriptionId);

    @Lock(PESSIMISTIC_WRITE)
    @Query("""
        select tx from TransactionSql tx where tx.transactionCode = :transactionCode
            AND tx.isDeleted = false
    """)
    Optional<TransactionSql> getTransactionSqlByTransactionCodeForUpdate(String transactionCode);

    @Lock(PESSIMISTIC_WRITE)
    @Query("""
        select tx from TransactionSql tx where tx.id = :transactionId AND tx.isDeleted = false
    """)
    Optional<TransactionSql> getTransactionSqlByIdForUpdate(String transactionId);

    @Query("""
        SELECT t FROM TransactionSql t
        WHERE t.status = :status
          AND t.expiresAt < :now
          AND (t.isDeleted = false OR t.isDeleted IS NULL)
          AND t.entityType = 'ORDER'
          AND t.isDeleted = false
    """)
    List<TransactionSql> findByStatusAndExpiresAtBefore(
            @Param("status") Status status,
            @Param("now") Instant now
    );

    @Modifying
    @Query("""
    UPDATE TransactionSql t
    SET t.status = :status,
    t.expiresAt = null
    WHERE t.id IN :ids
    AND t.isDeleted = false\s
""")
    void updateStatusByIds(@Param("ids") Set<String> ids, @Param("status") Status status);

    @Query("""
        select (count(t) > 0)
        from OrderSql o, OrderItemSql oi, TransactionSql t
        where o.id = oi.orderId
          and o.id = t.entityId
          and t.entityType = com.vn.edufy.common.enums.transaction.EntityType.ORDER
          and o.studentId = :studentId
          and o.status = com.vn.edufy.common.enums.order.Status.PENDING
          and oi.status = com.vn.edufy.common.enums.orderitem.Status.PENDING
          and t.status = com.vn.edufy.common.enums.transaction.Status.PENDING
          and t.isDeleted = false\s
       \s""")
    boolean existsPendingBookingForStudent(
            @Param("studentId") String studentId
    );
    @Query("SELECT t FROM TransactionSql t WHERE t.entityId = :entityId AND t.entityType = :entityType")
    List<TransactionSql> findByEntityIdAndEntityType(
            @Param("entityId") String entityId,
            @Param("entityType") EntityType entityType
    );
}
