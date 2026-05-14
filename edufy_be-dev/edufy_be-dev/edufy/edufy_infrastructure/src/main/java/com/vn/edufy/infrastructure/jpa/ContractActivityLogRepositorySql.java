package com.vn.edufy.infrastructure.jpa;

import com.vn.edufy.infrastructure.entity.ContractActivityLogSql;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ContractActivityLogRepositorySql extends JpaRepository<ContractActivityLogSql, String> {
    List<ContractActivityLogSql> findByContractIdOrderByCreatedAtDesc(String contractId);
}
