package com.vn.edufy.business.dto.contract;

import lombok.Builder;
import lombok.Value;

@Value
@Builder
public class ContractVersionLockCommandDTO {
    String contractId;
    String versionId;
    String lockedBy;
}
