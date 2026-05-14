package com.vn.edufy.business.domain;

import lombok.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Getter @Setter @Builder @NoArgsConstructor @AllArgsConstructor
public class Contract {
    private String id;
    private String adminId;
    private String tutorId;
    private String contractTemplateId;
    private String title;
    private String code;
    private String contractType;
    private String counterpartyId;
    private LocalDateTime startDate;
    private LocalDateTime endDate;
    private LocalDateTime effectiveDate;
    private LocalDateTime expiresAt;
    private BigDecimal contractRate;
    private String paymentTerm;
    private String paymentAccount;
    private String contractStatus; // draft/signed/active/terminated
    private String previousStatus;
    private String terminationReason;
    private String term;
    private String signedPdfUrl;
    private String latestVersionId;
    private String adminNotes;
    private String signToken;
    private LocalDateTime signTokenExpiresAt;
    private LocalDateTime submittedAt;
    private LocalDateTime approvedAt;
    private String rejectedReason;
    private boolean workflowLock;
    private String createBy;
    private LocalDateTime createDate;
    private String lastModifiedBy;
    private LocalDateTime lastModifiedDate;
    private boolean isDeleted;
}
