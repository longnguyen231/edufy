package com.vn.edufy.business.repository;

import com.vn.edufy.business.domain.ContractComment;

import java.util.List;

public interface ContractCommentRepository {
    ContractComment save(ContractComment comment);

    List<ContractComment> findByContractIdOrderByCreatedAtAsc(String contractId);
}
