package com.vn.edufy.business.service.impl;

import com.vn.common_core.exception.BusinessException;
import com.vn.edufy.business.domain.Attachment;
import com.vn.edufy.business.domain.Contract;
import com.vn.edufy.business.domain.ContractSignature;
import com.vn.edufy.common.enums.contract.ContractStatus;
import com.vn.edufy.business.domain.Tutor;
import com.vn.edufy.business.repository.AttachmentRepository;
import com.vn.edufy.business.repository.ContractRepository;
import com.vn.edufy.business.repository.ContractSignatureRepository;
import com.vn.edufy.business.service.ContractSignatureService;
import com.vn.edufy.common.enums.contract.ContractSignatureRole;
import com.vn.edufy.common.enums.contract.ContractSignatureStatus;
import com.vn.edufy.common.enums.contract.SignatureType;
import com.vn.edufy.common.constant.DateTimeConstant;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@Slf4j
@RequiredArgsConstructor
@Transactional
public class ContractSignatureServiceImpl implements ContractSignatureService {

    private final ContractSignatureRepository contractSignatureRepository;
    private final AttachmentRepository attachmentRepository;
    private final ContractRepository contractRepository;

    @Override
    @Transactional
    public ContractSignature recordTutorESign(Contract contract,
                                              Tutor tutor,
                                              Attachment attachment,
                                              String signedPayload,
                                              boolean updateContractStatus) {
        String signerId = tutor.getId();
        String displayName = buildTutorDisplayName(tutor);
        return saveSignature(contract,
                signerId,
                displayName,
                ContractSignatureRole.TUTOR,
                ContractSignatureStatus.SIGNED,
                SignatureType.E_SIGN,
                attachment,
                signedPayload,
                updateContractStatus);
    }

    @Override
    @Transactional
    public ContractSignature recordAdminUpload(Contract contract,
                                               String adminId,
                                               String adminDisplayName,
                                               Attachment attachment,
                                               String signedPayload) {
        return saveSignature(contract,
                adminId,
                adminDisplayName,
                ContractSignatureRole.ADMIN,
                ContractSignatureStatus.SIGNED,
                SignatureType.UPLOAD,
                attachment,
                signedPayload,
                false);
    }

    private ContractSignature saveSignature(Contract contract,
                                            String signerId,
                                            String signedBy,
                                            ContractSignatureRole role,
                                            ContractSignatureStatus status,
                                            SignatureType signatureType,
                                            Attachment attachment,
                                            String signedPayload,
                                            boolean updateContractStatus) {
        String contractId = contract.getId();
        ensureContractSignable(contract);
        cleanupExistingSignatures(contractId, role);

        LocalDateTime now = LocalDateTime.now(DateTimeConstant.VIETNAM_ZONE_ID);
        String attachmentId = attachment != null ? attachment.getId() : null;

        ContractSignature signature = ContractSignature.builder()
                .id(UUID.randomUUID().toString())
                .contractId(contractId)
                .attachmentId(attachmentId)
                .signedBy(signedBy)
                .signerId(signerId)
                .role(role)
                .status(status)
                .signatureType(signatureType)
                .signedPayload(normalizePayload(signedPayload))
                .signedAt(now)
                .deleted(false)
                .createdBy(signerId)
                .createdDate(now)
                .lastModifiedBy(signerId)
                .lastModifiedDate(now)
                .build();

        ContractSignature savedSignature = contractSignatureRepository.save(signature);
        log.info("[ContractSignature] Saved {} signature for contract {}", role, contractId);

        if (updateContractStatus) {
            updateContractStatus(contract, signerId, now);
        }

        return savedSignature;
    }

    private void cleanupExistingSignatures(String contractId, ContractSignatureRole role) {
        var existing = contractSignatureRepository.findByContractIdAndRole(contractId, role);
        if (existing.isEmpty()) {
            return;
        }

        Set<String> attachmentIds = existing.stream()
                .map(ContractSignature::getAttachmentId)
                .filter(id -> id != null && !id.isBlank())
                .collect(Collectors.toSet());
        if (!attachmentIds.isEmpty()) {
            attachmentRepository.deleteByIds(attachmentIds);
        }
        contractSignatureRepository.deleteByContractIdAndRole(contractId, role);
    }

    private void updateContractStatus(Contract contract, String actorId, LocalDateTime now) {
        if (contract == null) {
            return;
        }
        if (ContractStatus.SIGNED.toLegacyValue().equalsIgnoreCase(contract.getContractStatus())) {
            return;
        }
        contract.setContractStatus(ContractStatus.SIGNED.toLegacyValue());
        contract.setLastModifiedBy(actorId);
        contract.setLastModifiedDate(now);
        contractRepository.save(contract);
    }

    private String buildTutorDisplayName(Tutor tutor) {
        String last = tutor.getLastName() == null ? "" : tutor.getLastName();
        String first = tutor.getFirstName() == null ? "" : tutor.getFirstName();
        String fullName = (last + " " + first).trim();
        return fullName.isEmpty() ? tutor.getUsername() : fullName;
    }

    private void ensureContractSignable(Contract contract) {
        ContractStatus currentStatus = ContractStatus.fromLegacy(contract.getContractStatus());
        if (currentStatus == ContractStatus.TERMINATED) {
            throw new BusinessException(
                    HttpStatus.BAD_REQUEST.value(),
                    "Hợp đồng đã chấm dứt, không thể tiếp tục ký.",
                    HttpStatus.BAD_REQUEST
            );
        }
    }

    private String normalizePayload(String payload) {
        if (payload == null || payload.isBlank()) {
            return null;
        }
        String escaped = payload
                .replace("\\", "\\\\")
                .replace("\"", "\\\"")
                .replace("\n", "\\n")
                .replace("\r", "\\r");
        return "{\"data\":\"" + escaped + "\"}";
    }
}
