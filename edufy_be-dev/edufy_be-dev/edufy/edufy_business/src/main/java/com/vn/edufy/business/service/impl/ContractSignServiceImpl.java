package com.vn.edufy.business.service.impl;

import com.vn.common_core.exception.BusinessException;
import com.vn.edufy.business.config.AwsS3Properties;
import com.vn.edufy.business.domain.Attachment;
import com.vn.edufy.business.domain.Tutor;
import com.vn.edufy.business.repository.AttachmentRepository;
import com.vn.edufy.business.repository.ContractRepository;
import com.vn.edufy.business.repository.UserRepository;
import com.vn.edufy.business.service.ContractPreviewService;
import com.vn.edufy.business.service.ContractSignService;
import com.vn.edufy.business.service.EmailService;
import com.vn.edufy.common.dto.contract.SignedContractMailDTO;
import com.vn.edufy.common.enums.attachment.EntityType;
import com.vn.edufy.common.constant.DateTimeConstant;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.presigner.S3Presigner;
import software.amazon.awssdk.transfer.s3.S3TransferManager;

import java.io.File;
import java.time.LocalDateTime;
import java.util.UUID;

import com.vn.edufy.common.enums.contract.ContractActivityAction;
import com.vn.edufy.common.enums.contract.ContractStatus;
import com.vn.edufy.business.repository.ContractActivityLogRepository;
@Service
@RequiredArgsConstructor
@Slf4j
public class ContractSignServiceImpl implements ContractSignService {

    private final ContractRepository contractRepo;
    private final ContractPreviewService previewService;
    private final EmailService emailService;
    private final AttachmentRepository attachmentRepository;
    private final UserRepository<Tutor> tutorRepository;
    private final ContractLinkGuard contractLinkGuard;
    private final AwsS3Properties awsS3Properties;
    private final S3Client s3Client;
    private final S3Presigner s3Presigner;
    private final S3TransferManager s3TransferManager;
    private final ContractActivityLogRepository contractActivityLogRepository;

    private static final String CONTRACTS_DIR = "contracts/";

    private String saveFinalPdf(String contractId, byte[] pdfBytes) {
        try {
            String key = CONTRACTS_DIR + contractId + "/signed.pdf";
            return S3Upload.uploadFile(s3Client, awsS3Properties.getBucket(), key, "application/pdf", pdfBytes);
        } catch (Exception e) {
            throw new RuntimeException("Cannot upload signed contract to S3", e);
        }
    }

    private String storeUploadedContract(String contractId, MultipartFile file) {
        try {
            String key = CONTRACTS_DIR + contractId + "/signed-" + System.currentTimeMillis() + "-" +
                    new File(file.getOriginalFilename() == null ? "signed-contract.pdf" : file.getOriginalFilename()).getName();
            return S3Upload.uploadMultipartFile(s3Client, s3TransferManager, awsS3Properties.getBucket(), key, file.getContentType(), file);
        } catch (Exception e) {
            throw new RuntimeException("Cannot upload signed contract to S3", e);
        }
    }

    private void persistSignedAttachment(String contractId, String tutorId, String url,
                                         String fileName, String mimeType, long size) {
        attachmentRepository.save(Attachment.builder()
                .entityId(contractId)
                .entityType(EntityType.CONTRACT)
                .url(url)
                .name(fileName)
                .mimeType(mimeType)
                .build());
    }

    @Override
    @Transactional
    public void signByTutor(String contractId, String tutorId, MultipartFile signedFile) {
        var contract = contractRepo.findById(contractId)
                .orElseThrow(() -> new BusinessException(
                        HttpStatus.NOT_FOUND.value(),
                        "Không tìm thấy hợp đồng.",
                        HttpStatus.NOT_FOUND));
        contractLinkGuard.ensureLinkActive(contract);
        ContractStatus status = ContractStatus.fromLegacy(contract.getContractStatus());
        if (!(status == ContractStatus.DRAFT || status == ContractStatus.PENDING || status == ContractStatus.ACTIVE)) {
            throw new BusinessException(
                    HttpStatus.BAD_REQUEST.value(),
                    "Trạng thái hợp đồng không cho phép ký.",
                    HttpStatus.BAD_REQUEST
            );
        }

        Tutor tutor = tutorRepository.getUserById(contract.getTutorId())
                .orElseThrow(() -> new BusinessException(
                        HttpStatus.NOT_FOUND.value(),
                        "Không tìm thấy thông tin gia sư.",
                        HttpStatus.NOT_FOUND
                ));

        if (!tutor.getId().equals(tutorId)) {
            throw new BusinessException(
                    HttpStatus.FORBIDDEN.value(),
                    "Bạn không có quyền ký hợp đồng này.",
                    HttpStatus.FORBIDDEN
            );
        }

        if (StringUtils.hasText(contract.getSignedPdfUrl())) {
            throw new BusinessException(
                    HttpStatus.CONFLICT.value(),
                    "Hợp đồng đã có bản ký hợp lệ.",
                    HttpStatus.CONFLICT
            );
        }

        final String tutorEmail = tutor.getEmail();
        final String tutorName  = ((tutor.getLastName() == null ? "" : tutor.getLastName()) + " "
                + (tutor.getFirstName() == null ? "" : tutor.getFirstName())).trim();

        String signedUrl;
        String fileName;
        String mimeType;
        long fileSize;

        if (signedFile != null && !signedFile.isEmpty()) {
            signedUrl = storeUploadedContract(contractId, signedFile);
            fileName = new File(signedFile.getOriginalFilename() == null ? "signed-contract.pdf" : signedFile.getOriginalFilename()).getName();
            mimeType = signedFile.getContentType();
            fileSize = signedFile.getSize();
        } else {
            byte[] pdfBytes = previewService.buildPreviewPdf(contractId);
            signedUrl = saveFinalPdf(contractId, pdfBytes);
            fileName = "signed-preview.pdf";
            mimeType = "application/pdf";
            fileSize = pdfBytes.length;
        }

        contract.setPreviousStatus(contract.getContractStatus());
        contract.setContractStatus(ContractStatus.SIGNED.toLegacyValue());
        contract.setSignedPdfUrl(signedUrl);
        contract.setLastModifiedDate(LocalDateTime.now(DateTimeConstant.VIETNAM_ZONE_ID));
        contract.setLastModifiedBy(tutorId);
        contract.setWorkflowLock(false);
        contractRepo.save(contract);

        persistSignedAttachment(contractId, tutorId, signedUrl, fileName, mimeType, fileSize);

        logActivity(contractId, tutorId, ContractActivityAction.SIGN, "Tutor signed contract");

        emailService.sendSignedContractMail(
                SignedContractMailDTO.builder()
                        .tutorId(tutorId)
                        .contractId(contractId)
                        .pdfUrl(signedUrl)
                        .to(tutorEmail)
                        .fullName(tutorName)
                        .build()
        );
    }

    @Override
    @Transactional
    public void finalizeContract(String contractId) {
        log.info("[finalizeContract] Start finalizing contract {}", contractId);
        var contract = contractRepo.findById(contractId)
                .orElseThrow(() -> new BusinessException(
                        HttpStatus.NOT_FOUND.value(),
                        "Không tìm thấy hợp đồng: " + contractId,
                        HttpStatus.NOT_FOUND));

        String beforeStatus = contract.getContractStatus();
        log.info("[finalizeContract] Current status for {} is {}", contractId, beforeStatus);

        contract.setPreviousStatus(contract.getContractStatus());
        contract.setContractStatus(ContractStatus.SIGNED.toLegacyValue());
        contract.setLastModifiedDate(LocalDateTime.now(DateTimeConstant.VIETNAM_ZONE_ID));

        log.info("[finalizeContract] Updated status for {} to {} (before was {})", contractId, contract.getContractStatus(), beforeStatus);

        var saved = contractRepo.save(contract);
        log.info("[finalizeContract] Persisted status for {} now {}", contractId, saved.getContractStatus());

        contractRepo.flush();
        log.info("[finalizeContract] Flushed transaction for {}", contractId);
    }

    private void logActivity(String contractId, String actorId, ContractActivityAction action, String message) {
        contractActivityLogRepository.save(com.vn.edufy.business.domain.ContractActivityLog.builder()
                .id(UUID.randomUUID().toString())
                .contractId(contractId)
                .actorId(actorId)
                .actorRole("TUTOR")
                .action(action)
                .message(message == null ? action.name() : message)
                .metadata(null)
                .createdAt(LocalDateTime.now(DateTimeConstant.VIETNAM_ZONE_ID))
                .build());
    }
}
