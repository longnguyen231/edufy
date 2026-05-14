package com.vn.edufy.business.service;

import com.vn.edufy.business.dto.contract.AdminContractDTO;
import com.vn.edufy.business.dto.contract.CreateContractCommandDTO;
import com.vn.edufy.business.dto.contract.RenewContractCommandDTO;
import com.vn.edufy.business.dto.contract.TutorContractStatusDTO;
import com.vn.edufy.common.dto.contract.ContractSigningViewDTO;
import com.vn.edufy.common.dto.contract.ContractTemplateDTO;

public interface ContractService {
    ContractTemplateDTO getTemplateById(String templateId);
    ContractSigningViewDTO getContractForSigning(String contractId);
    ContractSigningViewDTO enrichAfterTutorSign(String contractId,
                                                java.math.BigDecimal contractValue,
                                                String paymentAccount,
                                                java.time.LocalDateTime effectiveDate,
                                                java.time.LocalDateTime endDate);
    com.vn.edufy.business.domain.ContractVersion createSignedVersion(String contractId, String lockedBy);

    TutorContractStatusDTO getTutorContractStatus(String tutorId);

    AdminContractDTO createNewContract(CreateContractCommandDTO command);

    AdminContractDTO renewContract(RenewContractCommandDTO command);
}
