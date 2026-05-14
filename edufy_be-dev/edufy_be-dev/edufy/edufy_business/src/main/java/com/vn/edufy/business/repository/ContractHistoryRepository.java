package com.vn.edufy.business.repository;

import com.vn.edufy.business.domain.ContractHistory;

import java.util.List;

public interface ContractHistoryRepository {
    ContractHistory save(ContractHistory history);

    /**
     * Fetch history entries for a contract ordered by createdDate desc.
     */
    List<ContractHistory> findByContractId(String contractId);
}
