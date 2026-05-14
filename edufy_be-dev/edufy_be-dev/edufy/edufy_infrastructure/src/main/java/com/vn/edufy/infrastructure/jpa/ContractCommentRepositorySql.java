package com.vn.edufy.infrastructure.jpa;

import com.vn.edufy.infrastructure.entity.ContractCommentSql;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ContractCommentRepositorySql extends JpaRepository<ContractCommentSql, String> {
    List<ContractCommentSql> findByContractIdOrderByCreatedAtAsc(String contractId);
}
