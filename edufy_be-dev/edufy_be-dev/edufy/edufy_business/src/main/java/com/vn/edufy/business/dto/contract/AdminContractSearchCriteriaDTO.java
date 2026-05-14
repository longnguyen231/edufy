package com.vn.edufy.business.dto.contract;

import com.vn.edufy.common.enums.contract.ContractStatus;
import lombok.Builder;
import lombok.Value;

import java.time.LocalDateTime;
import java.util.Set;

@Value
@Builder
public class AdminContractSearchCriteriaDTO {
    String query;
    Set<ContractStatus> statuses;
    String counterpartyId;
    Set<String> tagIds;
    LocalDateTime effectiveFrom;
    LocalDateTime effectiveTo;
    LocalDateTime expiresFrom;
    LocalDateTime expiresTo;
    LocalDateTime updatedFrom;
    LocalDateTime updatedTo;
    Boolean renewable;
}
