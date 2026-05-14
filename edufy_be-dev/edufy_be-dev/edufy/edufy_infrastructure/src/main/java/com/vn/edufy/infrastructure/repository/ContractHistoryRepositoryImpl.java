package com.vn.edufy.infrastructure.repository;

import com.vn.edufy.business.domain.ContractHistory;
import com.vn.edufy.business.repository.ContractHistoryRepository;
import com.vn.edufy.infrastructure.jpa.ContractHistoryRepositorySql;
import com.vn.edufy.infrastructure.mapper.ContractHistorySqlMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.stream.Collectors;

@Repository
@RequiredArgsConstructor
public class ContractHistoryRepositoryImpl implements ContractHistoryRepository {

    private final ContractHistoryRepositorySql jpaRepository;
    private final ContractHistorySqlMapper mapper;

    @Override
    public ContractHistory save(ContractHistory history) {
        var saved = jpaRepository.save(mapper.toEntity(history));
        return mapper.toDomain(saved);
    }

    @Override
    public List<ContractHistory> findByContractId(String contractId) {
        return jpaRepository.findByContractIdOrderByCreatedDateDesc(contractId)
                .stream()
                .map(mapper::toDomain)
                .collect(Collectors.toList());
    }
}
