package com.vn.edufy.infrastructure.jpa;

import com.vn.edufy.common.enums.contract.ContractSignatureRole;
import com.vn.edufy.infrastructure.entity.ContractSignatureSql;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface ContractSignatureRepositorySql extends JpaRepository<ContractSignatureSql, String> {

    @Query("SELECT s FROM ContractSignatureSql s WHERE s.contractId = :contractId AND (s.deleted = false OR s.deleted IS NULL)")
    List<ContractSignatureSql> findSignaturesByContractId(@Param("contractId") String contractId);

    void deleteByContractId(String contractId);

    void deleteByContractIdAndRole(String contractId, ContractSignatureRole role);

    List<ContractSignatureSql> findByContractIdAndRole(String contractId, ContractSignatureRole role);
}
