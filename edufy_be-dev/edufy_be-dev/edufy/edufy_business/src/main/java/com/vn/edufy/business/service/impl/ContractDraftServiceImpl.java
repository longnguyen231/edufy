package com.vn.edufy.business.service.impl;

import com.vn.common_core.exception.BusinessException;
import com.vn.edufy.business.domain.Attachment;
import com.vn.edufy.business.domain.Contract;
import com.vn.edufy.business.config.TutorContractProperties;
import com.vn.edufy.business.domain.Tutor;
import com.vn.edufy.business.repository.AttachmentRepository;
import com.vn.edufy.business.repository.ContractRepository;
import com.vn.edufy.business.repository.ContractTemplateRepository;
import com.vn.edufy.business.repository.UserRepository;
import com.vn.edufy.business.repository.TutorSubscriptionRepository;
import com.vn.edufy.business.service.ContractDraftService;
import com.vn.edufy.business.service.ContractSignatureService;
import com.vn.edufy.business.service.impl.ContractDocumentService;
import com.vn.edufy.common.dto.contract.CreateContractDraftRequest;
import com.vn.edufy.common.dto.contract.CreateContractDraftResponse;
import com.vn.edufy.common.enums.attachment.EntityType;
import com.vn.edufy.common.constant.DateTimeConstant;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.file.Files;
import java.nio.file.Path;
import java.time.LocalDateTime;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Slf4j
public class ContractDraftServiceImpl implements ContractDraftService {

    private static final String STATUS_DRAFT = "draft";

    private final ContractRepository contractRepo;
    private final AttachmentRepository attachmentRepo;
    private final ContractTemplateRepository templateRepo;
    private final ContractDocumentService contractDocumentService;
    private final TutorContractProperties tutorContractProperties;
    private final ContractSignatureService contractSignatureService;
    private final UserRepository<Tutor> tutorRepository;
    private final TutorSubscriptionRepository tutorSubscriptionRepository;

    private String saveSignatureToStorage(String contractId, String fileName, byte[] bytes) {
        try {
            var dir = Path.of("storage/contracts", contractId, "signatures");
            Files.createDirectories(dir);
            var dest = dir.resolve(fileName);
            Files.write(dest, bytes);
            return "/static/contracts/" + contractId + "/signatures/" + fileName;
        } catch (Exception e) {
            throw new RuntimeException("Cannot save signature", e);
        }
    }

    @Override
    @Transactional
    public CreateContractDraftResponse createDraft(CreateContractDraftRequest req) {
        // ✅ Validate template (skip for tutor template)
        if (!tutorContractProperties.matchesTemplateIdentifier(req.getTemplateId())) {
            templateRepo.findById(req.getTemplateId())
                    .orElseThrow(() -> new IllegalArgumentException("Template not found"));
        }

        // ✅ Check nếu đã có draft tồn tại cho tutor + template
        var existingDraft = contractRepo.findByTutorIdAndContractTemplateIdAndContractStatus(
                req.getTutorId(),
                req.getTemplateId(),
                STATUS_DRAFT
        );

        Contract contract;
        if (existingDraft.isPresent()) {
            contract = existingDraft.get();
        } else {
            var subscriptionOpt = tutorSubscriptionRepository.findCurrentByTutorId(req.getTutorId());
            LocalDateTime startDate = subscriptionOpt
                    .map(s -> LocalDateTime.ofInstant(s.getStartAt(), DateTimeConstant.VIETNAM_ZONE_ID))
                    .orElse(null);
            LocalDateTime endDate = subscriptionOpt
                    .map(s -> LocalDateTime.ofInstant(s.getEndAt(), DateTimeConstant.VIETNAM_ZONE_ID))
                    .orElse(null);
            contract = Contract.builder()
                    .id(UUID.randomUUID().toString())
                    .tutorId(req.getTutorId())
                    .contractTemplateId(req.getTemplateId())
                    .contractStatus(STATUS_DRAFT)
                    .startDate(startDate)
                    .endDate(endDate)
                    .effectiveDate(startDate)
                    .expiresAt(endDate)
                    .createDate(LocalDateTime.now(DateTimeConstant.VIETNAM_ZONE_ID))
                    .isDeleted(false)
                    .build();
            contractRepo.save(contract);
        }
        String contractId = contract.getId();

        // ✍️ Nếu có signatureUrl => thêm mới hoặc cập nhật
        String attachmentId = null;
        if (req.getSignatureUrl() != null && !req.getSignatureUrl().isBlank()) {
            var attachment = attachmentRepo.save(
                    Attachment.builder()
                            .url(req.getSignatureUrl())
                            .name("tutor-signature")
                            .entityId(contractId)
                            .entityType(EntityType.CONTRACT_SIGNATURE)
                            .mimeType("image/png")
                            .build()
            );
            attachmentId = attachment.getId();

            Tutor tutor = tutorRepository.getUserById(req.getTutorId())
                    .orElseThrow(() -> new BusinessException(
                            HttpStatus.NOT_FOUND.value(),
                            "Tutor not found: " + req.getTutorId(),
                            HttpStatus.NOT_FOUND
                    ));

            contractSignatureService.recordTutorESign(contract, tutor, attachment, null, false);
        }

        return CreateContractDraftResponse.builder()
                .contractId(contractId)
                .previewId(contractId)
                .signatureAttachmentId(attachmentId)
                .build();
    }

    @Override
    @Transactional(readOnly = true)
    public byte[] getDraftById(String contractId) {
        var contractOptional = contractRepo.findById(contractId);
        if (contractOptional.isEmpty()) {
            log.warn("[getDraftById] Contract {} not found", contractId);
            throw new BusinessException(
                    HttpStatus.NOT_FOUND.value(),
                    "Contract draft not found",
                    HttpStatus.NOT_FOUND
            );
        }

        var contract = contractOptional.get();
        var status = contract.getContractStatus();
        if (!STATUS_DRAFT.equalsIgnoreCase(status)) {
            log.warn("[getDraftById] Contract {} in invalid status {}", contractId, status);
            throw new BusinessException(
                    HttpStatus.CONFLICT.value(),
                    "Hợp đồng không ở trạng thái nháp nên không thể tải bản nháp.",
                    HttpStatus.CONFLICT
            );
        }

        var bytes = contractDocumentService.renderPdf(contractId);
        log.info("[getDraftById] Generated draft PDF for contract {} ({} bytes)", contractId, bytes.length);
        return bytes;
    }
}
