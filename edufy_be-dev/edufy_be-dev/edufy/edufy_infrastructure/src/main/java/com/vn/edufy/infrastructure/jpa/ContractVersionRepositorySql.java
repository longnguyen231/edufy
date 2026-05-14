package com.vn.edufy.infrastructure.jpa;

import com.vn.edufy.infrastructure.entity.ContractVersionSql;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ContractVersionRepositorySql extends JpaRepository<ContractVersionSql, String> {
    List<ContractVersionSql> findByContractIdOrderByVersionNoDesc(String contractId);

    Optional<ContractVersionSql> findFirstByContractIdAndLockedTrueOrderByVersionNoDesc(String contractId);
}
