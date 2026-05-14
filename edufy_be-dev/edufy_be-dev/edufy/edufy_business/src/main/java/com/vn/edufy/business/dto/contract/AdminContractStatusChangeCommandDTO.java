package com.vn.edufy.business.dto.contract;

import com.vn.edufy.common.enums.contract.ContractStatus;
import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class AdminContractStatusChangeCommandDTO {
    private final String contractId;
    private final String actorId;
    private final ContractStatus targetStatus;
    private final String reason;
}
