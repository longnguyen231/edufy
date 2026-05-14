package com.vn.edufy.infrastructure.repository;

import com.vn.edufy.business.domain.ContractTemplate;
import com.vn.edufy.business.repository.ContractTemplateRepository;
import com.vn.edufy.infrastructure.jpa.ContractTemplateRepositorySql;
import com.vn.edufy.infrastructure.mapper.ContractTemplateSqlMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Repository;

import java.util.Optional;
import java.util.List;
import java.util.stream.Collectors;

@Repository
@RequiredArgsConstructor
public class ContractTemplateRepositoryImpl implements ContractTemplateRepository {

    private final ContractTemplateRepositorySql jpa;
    private final ContractTemplateSqlMapper mapper;

    @Override
    public Optional<ContractTemplate> findById(String id) {
        return jpa.findActiveById(id).map(mapper::toDomain);
    }

    @Override
    public List<ContractTemplate> findActiveTemplates() {
        return jpa.findAllActive().stream()
                .map(mapper::toDomain)
                .collect(Collectors.toList());
    }
}
