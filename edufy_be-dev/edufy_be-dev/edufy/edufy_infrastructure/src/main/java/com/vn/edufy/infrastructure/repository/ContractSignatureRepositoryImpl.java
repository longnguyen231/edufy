package com.vn.edufy.infrastructure.repository;

import com.vn.edufy.business.domain.ContractSignature;
import com.vn.edufy.business.repository.ContractSignatureRepository;
import com.vn.edufy.common.enums.contract.ContractSignatureRole;
import com.vn.edufy.common.enums.contract.ContractSignatureStatus;
import com.vn.edufy.common.enums.contract.SignatureType;
import com.vn.edufy.infrastructure.jpa.ContractSignatureRepositorySql;
import com.vn.edufy.infrastructure.mapper.ContractSignatureSqlMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
@RequiredArgsConstructor
public class ContractSignatureRepositoryImpl implements ContractSignatureRepository {

    private final ContractSignatureRepositorySql jpa;
    private final ContractSignatureSqlMapper mapper;

    @Override
    public ContractSignature save(ContractSignature signature) {
        if (signature.getSignatureType() == null) {
            signature.setSignatureType(SignatureType.E_SIGN);
        }
        if (signature.getStatus() == null) {
            signature.setStatus(ContractSignatureStatus.PENDING);
        }
        var entity = mapper.toEntity(signature);
        if (entity.getSignatureType() == null) {
            entity.setSignatureType(signature.getSignatureType());
        }
        if (entity.getStatus() == null) {
            entity.setStatus(signature.getStatus());
        }
        var saved = jpa.save(entity);
        return mapper.toDomain(saved);
    }

    @Override
    public void deleteByContractId(String contractId) {
        jpa.deleteByContractId(contractId);
    }

    @Override
    public void deleteByContractIdAndRole(String contractId, ContractSignatureRole role) {
        jpa.deleteByContractIdAndRole(contractId, role);
    }

    @Override
    public List<ContractSignature> findByContractId(String contractId) {
        return jpa.findSignaturesByContractId(contractId)
                .stream()
                .map(mapper::toDomain)
                .toList();
    }

    @Override
    public List<ContractSignature> findByContractIdAndRole(String contractId, ContractSignatureRole role) {
        return jpa.findByContractIdAndRole(contractId, role)
                .stream()
                .map(mapper::toDomain)
                .toList();
    }
}
