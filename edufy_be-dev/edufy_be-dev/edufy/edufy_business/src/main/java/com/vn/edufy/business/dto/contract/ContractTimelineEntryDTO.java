package com.vn.edufy.business.dto.contract;

import com.vn.edufy.common.enums.contract.ContractActivityAction;
import lombok.Builder;
import lombok.Value;

import java.time.LocalDateTime;
@Value
@Builder
public class ContractTimelineEntryDTO {
    String id;
    LocalDateTime createdAt;
    String actorId;
    String actorRole;
    ContractActivityAction action;
    String message;
    String metadata;
}
