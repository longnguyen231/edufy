package com.vn.edufy.business.dto.contract;

import lombok.Builder;
import lombok.Value;

@Value
@Builder
public class AdminContractApprovalCommandDTO {
    String contractId;
    String approvedBy;
    String comment;
}
