package com.vn.edufy.application.dto.response.admin.contract;

import com.vn.edufy.common.enums.contract.ContractActivityAction;

import java.time.OffsetDateTime;

public record ContractTimelineEntryResponseDTO(
        String id,
        OffsetDateTime createdAt,
        String actorId,
        String actorRole,
        ContractActivityAction action,
        String message,
        String metadata
) {
}
