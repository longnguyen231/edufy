package com.vn.edufy.business.service.impl;

import com.vn.edufy.business.repository.ContractTemplateRepository;
import com.vn.edufy.business.service.ContractTemplateService;
import com.vn.edufy.common.dto.contract.ContractTemplateDTO;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class ContractTemplateServiceImpl implements ContractTemplateService {

    private final ContractTemplateRepository contractTemplateRepository;

    @Override
    public ContractTemplateDTO getTemplateById(String id) {
        var template = contractTemplateRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Template not found"));

        return ContractTemplateDTO.builder()
                .id(template.getId())
                .title(template.getTitle())
                .content(template.getContent())
                .adminId(template.getAdminId())
                .lastModifiedDate(template.getLastModifiedDate())
                .build();
    }

    @Override
    public List<ContractTemplateDTO> listActiveTemplates() {
        return contractTemplateRepository.findActiveTemplates().stream()
                .map(template -> ContractTemplateDTO.builder()
                        .id(template.getId())
                        .title(template.getTitle())
                        .content(template.getContent())
                        .adminId(template.getAdminId())
                        .lastModifiedDate(template.getLastModifiedDate())
                        .build())
                .collect(Collectors.toList());
    }
}
