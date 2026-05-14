package com.vn.edufy.infrastructure.jpa;

import com.vn.edufy.common.enums.order.Status;
import com.vn.edufy.infrastructure.entity.OrderSql;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;
import java.util.Set;


public interface OrderRepositorySql extends JpaRepository<OrderSql, String> {
    @Query("SELECT o FROM OrderSql o WHERE o.id = :id AND o.isDeleted = false")
    Optional<OrderSql> findByOrderId(@Param("id") String id);

    @Query("SELECT o FROM OrderSql o WHERE o.id = :id AND o.isDeleted = false AND o.studentId = :studentId")
    Optional<OrderSql> findByOrderIdAndStudentId(@Param("id") String id, @Param("studentId") String studentId);

    @Query("SELECT o FROM OrderSql o WHERE o.id IN :ids AND o.isDeleted = false")
    List<OrderSql> findByOrderIdIn(@Param("ids") Set<String> ids);

    @Modifying
    @Query("""
    UPDATE OrderSql o
    SET o.status = :status
    WHERE o.id IN :orderIds
      AND o.status = 'PENDING'
""")
    void updateStatusByIds(@Param("orderIds") Set<String> orderIds,
                          @Param("status") Status status);

    Optional<OrderSql> findFirstByStudentIdOrderByCreatedDateDesc(String studentId);
}
