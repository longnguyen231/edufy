// com.vn.edufy.business.service.ContractDraftService.java
package com.vn.edufy.business.service;

import com.vn.edufy.common.dto.contract.CreateContractDraftRequest;
import com.vn.edufy.common.dto.contract.CreateContractDraftResponse;

public interface ContractDraftService {
    CreateContractDraftResponse createDraft(CreateContractDraftRequest req);
    byte[] getDraftById(String contractId);
}
