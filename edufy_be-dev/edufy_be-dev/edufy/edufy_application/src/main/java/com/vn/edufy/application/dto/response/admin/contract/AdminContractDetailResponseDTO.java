package com.vn.edufy.application.dto.response.admin.contract;

import com.vn.edufy.common.enums.contract.ContractStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Set;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AdminContractDetailResponseDTO {

    private String id;
    private String title;
    private String code;
    private ContractStatus status;
    private String contractType;
    private String tutorId;
    private String contractTemplateId;
    private String counterpartyId;
    private String adminNotes;
    private BigDecimal contractRate;
    private String paymentTerm;
    private String paymentAccount;
    private OffsetDateTime startDate;
    private OffsetDateTime endDate;
    private OffsetDateTime effectiveDate;
    private OffsetDateTime expiresAt;
    private OffsetDateTime submittedAt;
    private OffsetDateTime approvedAt;
    private String rejectedReason;
    private String latestVersionId;
    private Set<String> tagIds;
    private List<String> attachmentIds;
    private boolean renewable;
    private boolean expiringSoon;
    private boolean hasLockedVersion;
    private boolean hasSignedPdf;
    private List<String> allowedActions;
    private String signedPdfUrl;
    private boolean tutorWantRenew;
}
