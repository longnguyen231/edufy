package com.vn.edufy.business.repository;

import com.vn.edufy.business.domain.ContractTemplate;
import java.util.Optional;
import java.util.List;

public interface ContractTemplateRepository {
    Optional<ContractTemplate> findById(String id);
    List<ContractTemplate> findActiveTemplates();
}
