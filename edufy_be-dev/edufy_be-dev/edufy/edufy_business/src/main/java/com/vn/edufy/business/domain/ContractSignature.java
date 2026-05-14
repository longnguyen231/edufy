package com.vn.edufy.business.domain;

import com.vn.edufy.common.enums.contract.ContractSignatureRole;
import com.vn.edufy.common.enums.contract.ContractSignatureStatus;
import com.vn.edufy.common.enums.contract.SignatureType;
import lombok.*;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ContractSignature {
    private String id;
    private String attachmentId;
    private String contractId;
    private String signedBy;
    private String signerId;
    private ContractSignatureRole role;
    @Builder.Default
    private ContractSignatureStatus status = ContractSignatureStatus.PENDING;
    @Builder.Default
    private SignatureType signatureType = SignatureType.E_SIGN;
    private String signedPayload;
    private LocalDateTime signedAt;
    private boolean deleted;
    private String createdBy;
    private LocalDateTime createdDate;
    private String lastModifiedBy;
    private LocalDateTime lastModifiedDate;
}
