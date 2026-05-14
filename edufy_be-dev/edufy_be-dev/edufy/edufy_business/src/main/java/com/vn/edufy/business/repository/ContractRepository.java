package com.vn.edufy.business.repository;

import com.vn.edufy.business.domain.Contract;
import com.vn.edufy.business.dto.contract.AdminContractSearchCriteriaDTO;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.time.LocalDateTime;
import java.util.Optional;

public interface ContractRepository {
    Contract save(Contract c);
    Optional<Contract> findById(String id);
    Optional<Contract> findByTutorIdAndContractTemplateIdAndContractStatus(
            String tutorId,
            String templateId,
            String status
    );

    void flush();

    boolean existsEffectiveContractForTutor(String tutorId, LocalDateTime now);

    Optional<Contract> findSignedContractByTutorId(String tutorId);

    Optional<Contract> findLatestByTutorIdAndContractStatus(String tutorId, String status);

    java.util.List<Contract> findEffectiveContractsForTutor(String tutorId, LocalDateTime now);

    Page<Contract> search(AdminContractSearchCriteriaDTO criteria, Pageable pageable);
}
