package com.vn.edufy.business.repository;

import com.vn.edufy.business.domain.ContractVersion;

import java.util.List;
import java.util.Optional;

public interface ContractVersionRepository {
    ContractVersion save(ContractVersion version);

    Optional<ContractVersion> findById(String id);

    List<ContractVersion> findByContractId(String contractId);

    Optional<ContractVersion> findLatestLockedVersion(String contractId);
}
