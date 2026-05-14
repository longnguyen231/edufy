package com.vn.edufy.business.domain;

import com.vn.edufy.common.enums.contract.ContractActivityAction;
import lombok.*;

import java.time.LocalDateTime;
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ContractActivityLog {
    private String id;
    private String contractId;
    private String actorId;
    private String actorRole;
    private ContractActivityAction action;
    private String message;
    private String metadata;
    private LocalDateTime createdAt;
}
