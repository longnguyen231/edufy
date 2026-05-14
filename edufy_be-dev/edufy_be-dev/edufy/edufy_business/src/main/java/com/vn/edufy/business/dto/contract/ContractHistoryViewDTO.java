package com.vn.edufy.business.dto.contract;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.Map;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ContractHistoryViewDTO {
    private String id;
    private String contractId;
    private String actionType;
    private String status;
    private String createdBy;
    private LocalDateTime createdDate;
    private Map<String, Object> snapshot;
    private Map<String, FieldChangeDTO> changes;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class FieldChangeDTO {
        private Object from;
        private Object to;
    }
}
