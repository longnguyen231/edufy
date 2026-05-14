package com.vn.edufy.business.service;

import com.vn.edufy.business.dto.contract.*;
import com.vn.edufy.business.dto.contract.AdminContractRejectCommandDTO;

public interface ContractWorkflowService {

    AdminContractDTO submit(AdminContractSubmitCommandDTO command);

    AdminContractDTO approve(AdminContractApprovalCommandDTO command);

    AdminContractDTO reject(AdminContractRejectCommandDTO command);

    AdminContractDTO reopen(AdminContractReopenCommandDTO command);

    AdminContractDTO changeStatus(AdminContractStatusChangeCommandDTO command);
}
