package com.vn.edufy.business.repository;

import com.vn.edufy.business.domain.ContractActivityLog;

import java.util.List;

public interface ContractActivityLogRepository {
    ContractActivityLog save(ContractActivityLog log);

    void saveAll(List<ContractActivityLog> logs);

    List<ContractActivityLog> findByContractIdOrderByCreatedAtDesc(String contractId);
}
