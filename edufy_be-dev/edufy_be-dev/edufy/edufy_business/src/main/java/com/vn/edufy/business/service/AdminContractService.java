package com.vn.edufy.business.service;

import com.vn.edufy.business.domain.ContractVersion;
import com.vn.edufy.business.dto.contract.*;
import com.vn.edufy.business.dto.contract.ContractTimelineEntryDTO;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.util.List;

public interface AdminContractService {

    AdminContractDTO create(AdminContractDTO contract);

    AdminContractDTO update(AdminContractDTO contract);

    AdminContractDTO get(String contractId);

    Page<AdminContractDTO> search(AdminContractSearchCriteriaDTO criteria, Pageable pageable);

    ContractVersion createVersion(ContractVersionCreateCommandDTO command);

    ContractVersion lockVersion(ContractVersionLockCommandDTO command);

    List<ContractVersion> listVersions(String contractId);

    ContractVersion getVersion(String contractId, String versionId);

    ContractVersionDiffViewDTO diff(String contractId, String baseVersionId, String compareVersionId);

    List<ContractTimelineEntryDTO> timeline(String contractId);

    /**
     * Return contract history snapshots (newest first) with computed field changes.
     */
    List<ContractHistoryViewDTO> history(String contractId);
}
