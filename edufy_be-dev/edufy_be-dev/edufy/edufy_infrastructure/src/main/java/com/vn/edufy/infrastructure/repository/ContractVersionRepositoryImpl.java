package com.vn.edufy.infrastructure.repository;

import com.vn.edufy.business.domain.ContractVersion;
import com.vn.edufy.business.repository.ContractVersionRepository;
import com.vn.edufy.infrastructure.jpa.ContractVersionRepositorySql;
import com.vn.edufy.infrastructure.mapper.ContractVersionSqlMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
@RequiredArgsConstructor
public class ContractVersionRepositoryImpl implements ContractVersionRepository {

    private final ContractVersionRepositorySql jpaRepository;
    private final ContractVersionSqlMapper mapper;

    @Override
    public ContractVersion save(ContractVersion version) {
        var entity = mapper.toEntity(version);
        var saved = jpaRepository.save(entity);
        return mapper.toDomain(saved);
    }

    @Override
    public Optional<ContractVersion> findById(String id) {
        return jpaRepository.findById(id).map(mapper::toDomain);
    }

    @Override
    public List<ContractVersion> findByContractId(String contractId) {
        return jpaRepository.findByContractIdOrderByVersionNoDesc(contractId)
                .stream()
                .map(mapper::toDomain)
                .toList();
    }

    @Override
    public Optional<ContractVersion> findLatestLockedVersion(String contractId) {
        return jpaRepository.findFirstByContractIdAndLockedTrueOrderByVersionNoDesc(contractId)
                .map(mapper::toDomain);
    }
}
