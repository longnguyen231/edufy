package com.vn.edufy.business.repository;

import com.vn.edufy.business.domain.ContractSignature;
import com.vn.edufy.common.enums.contract.ContractSignatureRole;

import java.util.List;

public interface ContractSignatureRepository {
    ContractSignature save(ContractSignature signature);
    void deleteByContractId(String contractId);
    void deleteByContractIdAndRole(String contractId, ContractSignatureRole role);
    List<ContractSignature> findByContractId(String contractId);
    List<ContractSignature> findByContractIdAndRole(String contractId, ContractSignatureRole role);
}
