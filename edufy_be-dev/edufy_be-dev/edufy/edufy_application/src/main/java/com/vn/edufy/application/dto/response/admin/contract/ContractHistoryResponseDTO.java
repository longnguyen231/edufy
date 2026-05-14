package com.vn.edufy.application.dto.response.admin.contract;

import lombok.Builder;
import lombok.Value;

import java.time.OffsetDateTime;
import java.util.Map;

@Value
@Builder
public class ContractHistoryResponseDTO {
    String id;
    String contractId;
    String actionType;
    String status;
    String createdBy;
    OffsetDateTime createdAt;
    Map<String, Object> snapshot;
    Map<String, FieldChangeResponse> changes;

    @Value
    @Builder
    public static class FieldChangeResponse {
        Object from;
        Object to;
    }
}
