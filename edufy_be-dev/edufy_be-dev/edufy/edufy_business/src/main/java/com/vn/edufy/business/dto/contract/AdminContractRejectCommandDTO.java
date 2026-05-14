package com.vn.edufy.business.dto.contract;

import lombok.Builder;
import lombok.Value;

@Value
@Builder
public class AdminContractRejectCommandDTO {
    String contractId;
    String rejectedBy;
    String reason;
}
