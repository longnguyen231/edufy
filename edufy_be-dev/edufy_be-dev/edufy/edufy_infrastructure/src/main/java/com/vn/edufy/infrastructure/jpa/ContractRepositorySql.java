package com.vn.edufy.infrastructure.jpa;

import com.vn.edufy.infrastructure.entity.ContractSql;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.Optional;

public interface ContractRepositorySql extends JpaRepository<ContractSql, String>, JpaSpecificationExecutor<ContractSql> {

    @Query("SELECT c FROM ContractSql c WHERE c.id = :id AND c.isDeleted = false")
    Optional<ContractSql> findActiveContractById(@Param("id") String id);

    Optional<ContractSql> findByTutorIdAndContractTemplateIdAndContractStatus(
            String tutorId,
            String contractTemplateId,
            String contractStatus
    );

    @Query("""
            SELECT CASE WHEN COUNT(c) > 0 THEN true ELSE false END
            FROM ContractSql c
            WHERE c.tutorId = :tutorId
            AND c.isDeleted = false
            AND c.contractStatus IN ('signed', 'active')
            AND (c.startDate IS NULL OR c.startDate <= :now)
            AND (c.endDate IS NULL OR c.endDate >= :now)
            """)
    boolean existsEffectiveContractForTutor(@Param("tutorId") String tutorId, @Param("now") LocalDateTime now);


    @Query("SELECT c FROM ContractSql c WHERE c.tutorId = :tutorId AND c.contractStatus = 'signed' AND c.isDeleted = false")
    Optional<ContractSql> findSignedContractByTutorId(String tutorId);

    @Query("""
            SELECT c FROM ContractSql c
            WHERE c.tutorId = :tutorId
              AND c.isDeleted = false
              AND c.contractStatus IN ('signed','active')
              AND (c.effectiveDate IS NULL OR c.effectiveDate <= :now)
              AND (c.expiresAt IS NULL OR c.expiresAt >= :now)
            """)
    java.util.List<ContractSql> findEffectiveContractsForTutor(@Param("tutorId") String tutorId, @Param("now") LocalDateTime now);

    Optional<ContractSql> findFirstByTutorIdAndContractStatusAndIsDeletedFalseOrderByLastModifiedDateDesc(
            String tutorId,
            String contractStatus
    );
}
