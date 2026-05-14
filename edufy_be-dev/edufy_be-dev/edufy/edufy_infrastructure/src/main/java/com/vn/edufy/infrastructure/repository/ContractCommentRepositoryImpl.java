package com.vn.edufy.infrastructure.repository;

import com.vn.edufy.business.domain.ContractComment;
import com.vn.edufy.business.repository.ContractCommentRepository;
import com.vn.edufy.infrastructure.jpa.ContractCommentRepositorySql;
import com.vn.edufy.infrastructure.mapper.ContractCommentSqlMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
@RequiredArgsConstructor
public class ContractCommentRepositoryImpl implements ContractCommentRepository {

    private final ContractCommentRepositorySql jpaRepository;
    private final ContractCommentSqlMapper mapper;

    @Override
    public ContractComment save(ContractComment comment) {
        var entity = mapper.toEntity(comment);
        var saved = jpaRepository.save(entity);
        return mapper.toDomain(saved);
    }

    @Override
    public List<ContractComment> findByContractIdOrderByCreatedAtAsc(String contractId) {
        return jpaRepository.findByContractIdOrderByCreatedAtAsc(contractId)
                .stream()
                .map(mapper::toDomain)
                .toList();
    }
}
