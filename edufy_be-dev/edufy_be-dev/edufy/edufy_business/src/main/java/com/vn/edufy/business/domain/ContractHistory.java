package com.vn.edufy.business.domain;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ContractHistory {
    private String id;
    private String contractId;
    private Integer versionNo;
    private String actionType;
    private String status;
    private String contractSnapshot;
    private LocalDateTime startDate;
    private LocalDateTime endDate;
    private LocalDateTime lastModifiedDate;
    private String lastModifiedBy;
    private Boolean deleted;
    private String createdBy;
    private LocalDateTime createdDate;
}
