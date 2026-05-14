package com.vn.edufy.application.dto.response.admin.contract;

import com.vn.edufy.common.enums.contract.ContractStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.OffsetDateTime;
import java.util.Set;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AdminContractSummaryResponseDTO {

    private String id;
    private String title;
    private String code;
    private ContractStatus status;
    private String contractType;
    private String tutorId;
    private String contractTemplateId;
    private String counterpartyId;
    private OffsetDateTime startDate;
    private OffsetDateTime endDate;
    private OffsetDateTime effectiveDate;
    private OffsetDateTime expiresAt;
    private OffsetDateTime updatedAt;
    private Set<String> tagIds;
    private boolean renewable;
    private boolean expiringSoon;
    private boolean hasLockedVersion;
    private boolean hasSignedPdf;
    private boolean tutorWantRenew;
}
