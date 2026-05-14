package com.vn.edufy.infrastructure.jpa;

import com.vn.edufy.infrastructure.entity.PayrollRequestSql;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface PayrollRequestRepositorySql extends JpaRepository<PayrollRequestSql, String>, JpaSpecificationExecutor<PayrollRequestSql> {

    PayrollRequestSql findFirstByTutorIdAndMonthAndYearAndIsDeletedFalseOrderByCreatedDateDesc(
            String tutorId,
            int month,
            int year
    );
    @Query("SELECT p FROM PayrollRequestSql p WHERE p.id = :id AND p.isDeleted = FALSE")
    PayrollRequestSql findPayrollRequestById(@Param("id") String id);

    @Modifying
    @Query("UPDATE PayrollRequestSql p SET p.isDeleted = true WHERE p.id = :id")
    int softDeleteById(@Param("id") String id);

    @Modifying
    @Query("UPDATE PayrollRequestSql p SET p.isDeleted = false WHERE p.id = :id")
    int restoreById(@Param("id") String id);

    @Modifying
    @Query("DELETE FROM PayrollRequestSql p WHERE p.id = :id")
    int hardDeleteById(@Param("id") String id);
}
