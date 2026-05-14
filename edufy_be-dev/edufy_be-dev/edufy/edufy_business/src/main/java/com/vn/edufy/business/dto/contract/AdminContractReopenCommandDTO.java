package com.vn.edufy.business.dto.contract;

import lombok.Builder;
import lombok.Value;

@Value
@Builder
public class AdminContractReopenCommandDTO {
    String contractId;
    String reopenedBy;
    String note;
}
