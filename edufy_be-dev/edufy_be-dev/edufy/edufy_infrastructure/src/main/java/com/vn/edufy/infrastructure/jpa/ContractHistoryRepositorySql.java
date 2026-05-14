package com.vn.edufy.infrastructure.jpa;

import com.vn.edufy.infrastructure.entity.ContractHistorySql;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ContractHistoryRepositorySql extends JpaRepository<ContractHistorySql, String> {
    List<ContractHistorySql> findByContractIdOrderByCreatedDateDesc(String contractId);
}
