package com.vn.edufy.infrastructure.repository;

import com.vn.edufy.business.domain.ContractActivityLog;
import com.vn.edufy.business.repository.ContractActivityLogRepository;
import com.vn.edufy.infrastructure.jpa.ContractActivityLogRepositorySql;
import com.vn.edufy.infrastructure.mapper.ContractActivityLogSqlMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
@RequiredArgsConstructor
public class ContractActivityLogRepositoryImpl implements ContractActivityLogRepository {

    private final ContractActivityLogRepositorySql jpaRepository;
    private final ContractActivityLogSqlMapper mapper;

    @Override
    public ContractActivityLog save(ContractActivityLog log) {
        var saved = jpaRepository.save(mapper.toEntity(log));
        return mapper.toDomain(saved);
    }

    @Override
    public void saveAll(List<ContractActivityLog> logs) {
        var entities = logs.stream()
                .map(mapper::toEntity)
                .toList();
        jpaRepository.saveAll(entities);
    }

    @Override
    public List<ContractActivityLog> findByContractIdOrderByCreatedAtDesc(String contractId) {
        return jpaRepository.findByContractIdOrderByCreatedAtDesc(contractId)
                .stream()
                .map(mapper::toDomain)
                .toList();
    }
}
