package com.vn.edufy.business.dto.contract;

import lombok.Builder;
import lombok.Value;

@Value
@Builder
public class AdminContractSubmitCommandDTO {
    String contractId;
    String versionId;
    String submittedBy;
    String message;
}
