package com.vn.edufy.business.service.impl;

import com.itextpdf.io.image.ImageDataFactory;
import com.itextpdf.kernel.geom.Rectangle;
import com.itextpdf.kernel.pdf.PdfDocument;
import com.itextpdf.kernel.pdf.PdfReader;
import com.itextpdf.kernel.pdf.PdfWriter;
import com.itextpdf.layout.Canvas;
import com.itextpdf.layout.element.Image;
import com.vn.edufy.business.config.AwsS3Properties;
import com.vn.edufy.business.config.TutorContractProperties;
import com.vn.edufy.business.domain.Attachment;
import com.vn.edufy.business.domain.Contract;
import com.vn.edufy.business.domain.Tutor;
import com.vn.edufy.business.domain.admin.AdminStatusChange;
import com.vn.edufy.business.domain.event.TutorStatusChangedEvent;
import com.vn.edufy.business.exception.SignatureStampErrorCode;
import com.vn.edufy.business.exception.SignatureStampException;
import com.vn.edufy.business.port.KeycloakAdminPort;
import com.vn.edufy.business.port.NotificationEmailPort;
import com.vn.edufy.business.repository.AttachmentRepository;
import com.vn.edufy.business.repository.TutorSubscriptionRepository;
import com.vn.edufy.business.repository.UserRepository;
import com.vn.edufy.business.repository.ContractRepository;
import com.vn.edufy.business.service.ContractSignatureService;
import com.vn.edufy.business.service.SignatureStampService;
import com.vn.edufy.common.enums.attachment.EntityType;
import com.vn.edufy.common.enums.tutor.Status;
import com.vn.edufy.common.constant.DateTimeConstant;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.time.LocalDateTime;
import java.util.Arrays;
import java.util.Base64;
import java.util.Locale;
import java.util.Optional;
import java.util.stream.Collectors;
import software.amazon.awssdk.services.s3.S3Client;

@Service
@Slf4j
@RequiredArgsConstructor
public class SignatureStampServiceImpl implements SignatureStampService {

    private static final float DEFAULT_WIDTH_RATIO = 0.25f;
    private static final float DEFAULT_HEIGHT_RATIO = 0.1f;
    private static final String CONTRACT_DIR = "contract";
    private static final String SIGNATURE_DIR = "signature";

    private final ContractDocumentService contractDocumentService;
    private final TutorContractProperties tutorContractProperties;
    private final AttachmentRepository attachmentRepository;
    private final ContractRepository contractRepository;
    private final ContractSignatureService contractSignatureService;
    private final AwsS3Properties awsS3Properties;
    private final S3Client s3Client;
    private final UserRepository<Tutor> tutorRepository;

    private final TutorSubscriptionRepository tutorSubscriptionRepository;
    private final KeycloakAdminPort keycloakAdminPort;
    private final Optional<NotificationEmailPort> notificationEmailPort;

    private void enableTutorIfNeeded(String tutorId) {
        if (tutorId == null || tutorId.isBlank()) {
            return;
        }
        tutorRepository.getUserById(tutorId).ifPresent(tutor -> {
            Status previous = tutor.getStatus();
            tutor.setStatus(Status.ACTIVE);
            if (tutor.getAccountId() != null) {
                // enable account in Keycloak when available
                keycloakAdminPort.setEnabled(tutor.getAccountId(), true);
            }
            tutorRepository.save(tutor);
            if (notificationEmailPort.isPresent()) {
                AdminStatusChange statusChange = AdminStatusChange.builder()
                        .changedBy("SYSTEM")
                        .previousStatus(previous != null ? previous.name() : null)
                        .newStatus(Status.ACTIVE.name())
                        .changedAt(LocalDateTime.now().atOffset(DateTimeConstant.VIETNAM_ZONE_OFFSET).toInstant())
                        .reason("Kích hoạt lại tài khoản sau khi ký hợp đồng.")
                        .build();
                TutorStatusChangedEvent event = TutorStatusChangedEvent.builder()
                        .tutorId(tutor.getId())
                        .statusChange(statusChange)
                        .build();
                notificationEmailPort.get().sendStatusChangeEmail(event);
            }
        });
    }

    @Override
    @Transactional
    public void applySignature(String contractId,
                               String signatureBase64,
                               String signerRole) {
        validateInput(contractId, signatureBase64, signerRole);
        var context = contractDocumentService.loadContext(contractId);
        if (context.contract() == null) {
            throw new SignatureStampException(
                    SignatureStampErrorCode.CONTRACT_NOT_FOUND,
                    "Không tìm thấy hợp đồng " + contractId
            );
        }
        var placeholder = resolvePlaceholder(context.contract(), signerRole);

        byte[] signatureBytes = decodeSignature(signatureBase64);
        byte[] stampedPdf = stampSignature(contractDocumentService.renderPdf(context), placeholder, signatureBytes);
        uploadSignedContract(contractId, stampedPdf);
        String signedUrl = buildFileUrl(buildContractKey(contractId));
        persistSignedUrl(context.contract(), signedUrl, signerRole);

        Attachment attachment = storeSignatureAttachment(contractId, signerRole, signatureBytes);
        persistSignatureRecord(context, attachment, extractPayloadForAudit(signatureBase64));

        enableTutorIfNeeded(context.tutor() != null ? context.tutor().getId() : null);
    }

    private Attachment storeSignatureAttachment(String contractId, String signerRole, byte[] signatureBytes) {
        String roleSlug = signerRole.toLowerCase(Locale.ROOT).replace(" ", "-");
        String fileName = roleSlug + "-" + System.currentTimeMillis() + ".png";
        String key = buildSignatureKey(contractId, fileName);
        String fileUrl;
        try {
            fileUrl = S3Upload.uploadFile(s3Client, awsS3Properties.getBucket(), key, "image/png", signatureBytes);
        } catch (Exception e) {
            throw new SignatureStampException(
                    SignatureStampErrorCode.PDF_PROCESSING_ERROR,
                    "Không thể lưu chữ ký lên hệ thống",
                    e
            );
        }
        Attachment attachment = Attachment.builder()
                .entityId(contractId)
                .entityType(EntityType.CONTRACT_SIGNATURE)
                .mimeType("image/png")
                .name(roleSlug + "-signature")
                .url(fileUrl)
                .build();
        return attachmentRepository.save(attachment);
    }

    private void persistSignatureRecord(ContractDocumentService.ContractContext context,
                                        Attachment attachment,
                                        String signedPayload) {
        if (context.tutor() == null) {
            throw new SignatureStampException(
                    SignatureStampErrorCode.INVALID_INPUT,
                    "Không tìm thấy thông tin gia sư cho hợp đồng " + context.contract().getId()
            );
        }
        contractSignatureService.recordTutorESign(
                context.contract(),
                context.tutor(),
                attachment,
                signedPayload,
                true
        );
    }

    private TutorContractProperties.SignaturePlaceholder resolvePlaceholder(Contract contract, String signerRole) {
        String templateCode = contract.getContractType() != null && !contract.getContractType().isBlank()
                ? contract.getContractType()
                : tutorContractProperties.getTemplateCode();

        // Try matching template+role, then role ignoring template, then common fallbacks.
        return tutorContractProperties.findPlaceholder(templateCode, signerRole)
                .or(() -> tutorContractProperties.findPlaceholder(templateCode, "COUNTERPARTY"))
                .or(() -> tutorContractProperties.findPlaceholder(templateCode, "TUTOR"))
                .or(() -> tutorContractProperties.findPlaceholderByKey(signerRole))
                .or(() -> tutorContractProperties.findPlaceholderByKey("COUNTERPARTY"))
                .or(() -> tutorContractProperties.findPlaceholderByKey("TUTOR"))
                .or(() -> tutorContractProperties.getSignaturePlaceholders().stream().findFirst())
                .orElseThrow(() -> new SignatureStampException(
                        SignatureStampErrorCode.INVALID_INPUT,
                        "Không tìm thấy cấu hình vị trí chữ ký cho vai trò " + signerRole
                ));
    }

    private byte[] stampSignature(byte[] basePdf,
                                  TutorContractProperties.SignaturePlaceholder placeholder,
                                  byte[] signatureBytes) {
        try (var input = new ByteArrayInputStream(basePdf);
             var reader = new PdfReader(input);
             var output = new ByteArrayOutputStream();
             var writer = new PdfWriter(output);
             var pdfDoc = new PdfDocument(reader, writer)) {

            int totalPages = pdfDoc.getNumberOfPages();
            int requestedPage = placeholder.getPageNumber() > 0 ? placeholder.getPageNumber() : 1;
            int targetPage = Math.min(Math.max(requestedPage, 1), totalPages);
            var page = pdfDoc.getPage(targetPage);
            Rectangle pageSize = page.getPageSize();

            float resolvedWidthRatio = resolveRatio(placeholder.getWidth(), DEFAULT_WIDTH_RATIO);
            float resolvedHeightRatio = resolveRatio(placeholder.getHeight(), DEFAULT_HEIGHT_RATIO);

            float absoluteWidth = Math.max(resolvedWidthRatio * pageSize.getWidth(), 12f);
            float absoluteHeight = Math.max(resolvedHeightRatio * pageSize.getHeight(), 12f);

            float left = clamp(placeholder.getX(), 0f, 1f) * pageSize.getWidth();
            left = Math.min(left, Math.max(pageSize.getWidth() - absoluteWidth, 0f));

            float topFromTop = clamp(placeholder.getY(), 0f, 1f) * pageSize.getHeight();
            topFromTop = clamp(topFromTop, 0f, pageSize.getHeight());
            float bottom = pageSize.getHeight() - topFromTop - absoluteHeight;
            if (bottom < 0f) {
                bottom = 0f;
            }

            Image image = new Image(ImageDataFactory.create(signatureBytes))
                    .scaleAbsolute(absoluteWidth, absoluteHeight)
                    .setFixedPosition(targetPage, left, bottom);

            new Canvas(page, pageSize).add(image);
            pdfDoc.close();
            return output.toByteArray();
        } catch (IOException ex) {
            throw new SignatureStampException(
                    SignatureStampErrorCode.PDF_PROCESSING_ERROR,
                    "Không thể đóng dấu chữ ký lên file PDF",
                    ex
            );
        }
    }

    private float resolveRatio(Float ratio, float fallback) {
        if (ratio != null && ratio > 0f) {
            return clamp(ratio, 0f, 1f);
        }
        return clamp(fallback, 0f, 1f);
    }

    private float clamp(float value, float min, float max) {
        return Math.min(Math.max(value, min), max);
    }

    private void validateInput(String contractId,
                               String signatureBase64,
                               String signerRole) {
        if (contractId == null || contractId.isBlank()) {
            throw new SignatureStampException(
                    SignatureStampErrorCode.INVALID_INPUT,
                    "Contract id must not be blank"
            );
        }
        if (signatureBase64 == null || signatureBase64.isBlank()) {
            throw new SignatureStampException(
                    SignatureStampErrorCode.INVALID_INPUT,
                    "Signature payload must not be blank"
            );
        }
        if (signerRole == null || signerRole.isBlank()) {
            throw new SignatureStampException(
                    SignatureStampErrorCode.INVALID_INPUT,
                    "Signer role must not be blank"
            );
        }
    }

    private byte[] decodeSignature(String signatureBase64) {
        try {
            String payload = signatureBase64.trim();
            int commaIndex = payload.indexOf(',');
            if (commaIndex >= 0) {
                payload = payload.substring(commaIndex + 1);
            }
            return Base64.getDecoder().decode(payload);
        } catch (IllegalArgumentException ex) {
            throw new SignatureStampException(
                    SignatureStampErrorCode.SIGNATURE_DECODE_FAILED,
                    "Signature image is not a valid Base64 encoded string",
                    ex
            );
        }
    }

    private String extractPayloadForAudit(String signatureBase64) {
        if (signatureBase64 == null) {
            return null;
        }
        String payload = signatureBase64.trim();
        int commaIndex = payload.indexOf(',');
        return commaIndex >= 0 ? payload.substring(commaIndex + 1) : payload;
    }

    private void uploadSignedContract(String contractId, byte[] content) {
        String key = buildContractKey(contractId);
        try {
            S3Upload.uploadFile(s3Client, awsS3Properties.getBucket(), key, "application/pdf", content);
        } catch (Exception e) {
            throw new SignatureStampException(
                    SignatureStampErrorCode.PDF_PROCESSING_ERROR,
                    "Không thể lưu file hợp đồng đã ký lên hệ thống",
                    e
            );
        }
    }

    private String buildContractKey(String contractId) {
        return CONTRACT_DIR + "/" + contractId + ".pdf";
    }

    private String buildSignatureKey(String contractId, String fileName) {
        return SIGNATURE_DIR + "/" + contractId + "/" + fileName;
    }

//    private String uploadToS3(String key, byte[] content, String contentType, String errorMessage) {
//        try {
//            PutObjectRequest.Builder builder = PutObjectRequest.builder()
//                    .bucket(awsS3Properties.getBucket())
//                    .key(key);
//            if (contentType != null && !contentType.isBlank()) {
//                builder.contentType(contentType);
//            }
//            s3Client.putObject(builder.build(), RequestBody.fromBytes(content));
//            return buildFileUrl(key);
//        } catch (Exception ex) {
//            throw new SignatureStampException(
//                    SignatureStampErrorCode.PDF_PROCESSING_ERROR,
//                    errorMessage,
//                    ex
//            );
//        }
//    }

    private String buildFileUrl(String key) {
        String publicUrl = awsS3Properties.getPublicUrl();
        if (publicUrl != null && !publicUrl.isBlank()) {
            String sanitizedBase = publicUrl.endsWith("/") ? publicUrl.substring(0, publicUrl.length() - 1) : publicUrl;
            return sanitizedBase + "/" + encodeKey(key);
        }
        return String.format("https://%s.s3.%s.amazonaws.com/%s",
                awsS3Properties.getBucket(),
                awsS3Properties.getRegion(),
                encodeKey(key));
    }

    private void persistSignedUrl(Contract contract, String signedUrl, String signerRole) {
        if (contract == null || signedUrl == null || signedUrl.isBlank()) {
            return;
        }
        contract.setSignedPdfUrl(signedUrl);
        contract.setLastModifiedDate(LocalDateTime.now(DateTimeConstant.VIETNAM_ZONE_ID));
        contract.setLastModifiedBy(signerRole);
        contractRepository.save(contract);
    }

    private String encodeKey(String key) {
        return Arrays.stream(key.split("/"))
                .map(part -> URLEncoder.encode(part, StandardCharsets.UTF_8))
                .collect(Collectors.joining("/"));
    }

}
