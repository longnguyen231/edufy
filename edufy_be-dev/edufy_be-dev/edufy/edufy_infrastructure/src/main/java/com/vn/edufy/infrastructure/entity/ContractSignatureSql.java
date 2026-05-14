package com.vn.edufy.infrastructure.entity;

import com.vn.edufy.common.enums.contract.ContractSignatureRole;
import com.vn.edufy.common.enums.contract.ContractSignatureStatus;
import com.vn.edufy.common.enums.contract.ContractSignatureStatusConverter;
import com.vn.edufy.common.enums.contract.SignatureType;
import jakarta.persistence.Column;
import jakarta.persistence.Convert;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Entity
@Table(name = "contract_signature")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ContractSignatureSql {

    @Id
    @Column(length = 36)
    private String id;

    @Column(name = "attachment_id")
    private String attachmentId;

    @Column(name = "contract_id")
    private String contractId;

    @Column(name = "signed_by")
    private String signedBy;

    @Column(name = "signer_id")
    private String signerId;

    @Enumerated(EnumType.STRING)
    @Column(name = "role", columnDefinition = "ENUM('ADMIN','TUTOR','COUNTERPARTY')")
    private ContractSignatureRole role;

    @Convert(converter = ContractSignatureStatusConverter.class)
    @Column(name = "status", columnDefinition = "ENUM('pending','signed','declined') DEFAULT 'pending'")
    private ContractSignatureStatus status;

    @Enumerated(EnumType.STRING)
    @Column(name = "signature_type", columnDefinition = "ENUM('E_SIGN','UPLOAD') NOT NULL DEFAULT 'E_SIGN'")
    private SignatureType signatureType;

    @Column(name = "signed_payload", columnDefinition = "json")
    private String signedPayload;

    @Column(name = "signed_at")
    private LocalDateTime signedAt;

    @Column(name = "is_deleted")
    private Boolean deleted;

    @Column(name = "create_by")
    private String createdBy;

    @Column(name = "created_date")
    private LocalDateTime createdDate;

    @Column(name = "last_modified_by")
    private String lastModifiedBy;

    @Column(name = "last_modified_date")
    private LocalDateTime lastModifiedDate;
}
