package com.vn.edufy.business.dto.contract;

import com.vn.edufy.common.enums.contract.ContractStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Set;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AdminContractDTO {
    private String id;
    private String title;
    private String code;
    private ContractStatus status;
    private String counterpartyId;
    private String contractTemplateId;
    private String tutorId;
    private String contractType;
    private String adminNotes;
    private BigDecimal contractRate;
    private String paymentTerm;
    private String paymentAccount;
    private LocalDateTime startDate;
    private LocalDateTime endDate;
    private LocalDateTime effectiveDate;
    private LocalDateTime expiresAt;
    private LocalDateTime submittedAt;
    private LocalDateTime approvedAt;
    private String rejectedReason;
    private String latestVersionId;
    private Set<String> tagIds;
    private List<String> attachmentIds;
    private String createdBy;
    private String updatedBy;
    private LocalDateTime updatedAt;
    private boolean renewable;
    private boolean expiringSoon;
    private boolean hasLockedVersion;
    private boolean hasSignedPdf;
    private List<String> allowedActions;
    private String signedPdfUrl;
    private boolean tutorWantRenew;
}
