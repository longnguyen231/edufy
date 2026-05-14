package com.vn.edufy.business.service;

import com.vn.edufy.common.dto.contract.ContractTemplateDTO;
import java.util.List;

public interface ContractTemplateService {
    ContractTemplateDTO getTemplateById(String id);
    List<ContractTemplateDTO> listActiveTemplates();
}
