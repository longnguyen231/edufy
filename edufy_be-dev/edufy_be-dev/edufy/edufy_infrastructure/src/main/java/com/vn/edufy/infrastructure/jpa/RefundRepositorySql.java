package com.vn.edufy.infrastructure.jpa;

import com.vn.edufy.common.enums.refund.Status;
import com.vn.edufy.infrastructure.entity.RefundSql;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface RefundRepositorySql extends JpaRepository<RefundSql, String>, JpaSpecificationExecutor<RefundSql> {
    @Query("SELECT r FROM RefundSql r WHERE r.id = :id AND r.isDeleted = false")
    Optional<RefundSql> findRefundById(@Param("id") String id);
    @Query("""
    SELECT CASE WHEN COUNT(r) > 0 THEN TRUE ELSE FALSE END
    FROM RefundSql r
    WHERE r.sessionId = :sessionId
      AND r.studentId = :studentId
      AND r.status IN :statuses
      AND r.isDeleted = FALSE
""")
    boolean existsSessionIdAndStudentIdAndStatusIn(
            @Param("sessionId") String sessionId,
            @Param("studentId") String studentId,
            @Param("statuses") List<Status> statuses
    );

    @Modifying
    @Query("UPDATE RefundSql r SET r.isDeleted = true WHERE r.id = :id")
    int softDeleteById(@Param("id") String id);

    @Modifying
    @Query("UPDATE RefundSql r SET r.isDeleted = false WHERE r.id = :id")
    int restoreById(@Param("id") String id);

    @Modifying
    @Query(value = "DELETE FROM RefundSql r WHERE r.id = :id")
    int hardDelete(@Param("id") String id);
}
