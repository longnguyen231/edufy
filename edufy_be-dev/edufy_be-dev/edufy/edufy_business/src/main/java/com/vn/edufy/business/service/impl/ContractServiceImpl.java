package com.vn.edufy.business.service.impl;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.vn.common_core.exception.BusinessException;
import com.vn.edufy.business.config.TutorContractProperties;
import com.vn.edufy.business.domain.Contract;
import com.vn.edufy.business.domain.ContractHistory;
import com.vn.edufy.business.domain.ContractVersion;
import com.vn.edufy.business.domain.Tutor;
import com.vn.edufy.business.domain.TutorSubscription;
import com.vn.edufy.business.port.KeycloakAdminPort;
import com.vn.edufy.business.port.NotificationEmailPort;
import com.vn.edufy.common.enums.contract.ContractStatus;
import com.vn.edufy.business.dto.contract.AdminContractDTO;
import com.vn.edufy.business.dto.contract.CreateContractCommandDTO;
import com.vn.edufy.business.dto.contract.RenewContractCommandDTO;
import com.vn.edufy.business.dto.contract.TutorContractStatusDTO;
import com.vn.edufy.business.mapper.AdminContractMapper;
import com.vn.edufy.business.repository.ContractHistoryRepository;
import com.vn.edufy.business.repository.ContractRepository;
import com.vn.edufy.business.repository.ContractTemplateRepository;
import com.vn.edufy.business.repository.ContractVersionRepository;
import com.vn.edufy.business.repository.UserRepository;
import com.vn.edufy.business.repository.TutorSubscriptionRepository;
import com.vn.edufy.business.service.ContractService;
import com.vn.edufy.business.service.ContractSignTokenService;
import com.vn.edufy.common.dto.contract.ContractSigningViewDTO;
import com.vn.edufy.common.dto.contract.ContractTemplateDTO;
import com.vn.edufy.business.service.handler.ContractViewHelper;
import com.vn.edufy.common.constant.DateTimeConstant;
import com.vn.edufy.common.enums.tutor.Status;
import com.vn.edufy.common.enums.tutor_subscription.TutorSubscriptionStatus;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.*;

@Service
@RequiredArgsConstructor
public class ContractServiceImpl implements ContractService {
    private static final int RENEWAL_WINDOW_DAYS = 30;
    private static final String HISTORY_ACTION_CREATE = "create";
    private static final String HISTORY_ACTION_UPDATE = "update";
    private static final DateTimeFormatter DATE_FORMATTER = DateTimeFormatter.ofPattern("dd/MM/yyyy");

    private final ContractTemplateRepository templateRepo;
    private final ContractRepository contractRepository;
    private final ContractVersionRepository contractVersionRepository;
    private final ContractHistoryRepository contractHistoryRepository;
    private final ContractDocumentService contractDocumentService;
    private final TutorContractProperties tutorContractProperties;
    private final AdminContractMapper adminContractMapper;
    private final ObjectMapper objectMapper;
    private final UserRepository<Tutor> tutorRepository;
    private final ContractLinkGuard contractLinkGuard;
    private final ContractSignTokenService contractSignTokenService;
    private final TutorSubscriptionRepository tutorSubscriptionRepository;
    private final TutorSubscriptionSupporter tutorSubscriptionSupporter;
    private final TutorStatusChangeNotifier tutorStatusChangeNotifier;
    private final KeycloakAdminPort keycloakAdminPort;
    private final Optional<NotificationEmailPort> notificationEmailPort;

    @Value("${qrcode.session-account-no:123456}")
    private String defaultPaymentAccount;
    @Value("${edufy.contract.url:http://localhost:3000}")
    private String contractBaseUrl;

    @Override
    public ContractTemplateDTO getTemplateById(String templateId) {
        var template = templateRepo.findById(templateId).orElse(null);
        if (template != null) {
            return ContractTemplateDTO.builder()
                    .id(template.getId())
                    .title(template.getTitle())
                    .content(template.getContent())
                    .adminId(template.getAdminId())
                    .lastModifiedDate(template.getLastModifiedDate())
                    .build();
        }

        if (tutorContractProperties.matchesTemplateIdentifier(templateId)) {
            return ContractTemplateDTO.builder()
                    .id(templateId != null && !templateId.isBlank()
                            ? templateId
                            : tutorContractProperties.getTemplateCode())
                    .title(tutorContractProperties.getTemplateTitle())
                    .content(contractDocumentService.getTemplateSource())
                    .lastModifiedDate(null)
                    .build();
        }

        throw new IllegalArgumentException("Template not found: " + templateId);
    }

    @Override
    public ContractSigningViewDTO getContractForSigning(String contractId) {
        var context = contractDocumentService.loadContext(contractId);
        var contract = context.contract();
        var template = contract.getContractTemplateId() != null && !contract.getContractTemplateId().isBlank()
                ? templateRepo.findById(contract.getContractTemplateId()).orElse(null)
                : null;
        Tutor tutor = context.tutor();
        boolean isTutorRegistered = false;
        if (tutor != null) {
            isTutorRegistered = tutorRepository.getVerifiedUserById(tutor.getId()).isPresent();
        }
        contractLinkGuard.ensureLinkActive(contract);
        var variables = context.variables();
        var partyA = tutorContractProperties.getPartyA();
        TutorSubscription currentSubscription = tutorSubscriptionRepository.findCurrentByTutorId(contract.getTutorId()).orElse(null);
        var resolvedValue = resolveContractValue(contract, currentSubscription);
        var resolvedPaymentAccount = resolvePaymentAccount(contract);
        var effectiveDate = resolveEffectiveDate(contract, currentSubscription);
        var expirationDate = resolveExpirationDate(contract, currentSubscription);

        return ContractSigningViewDTO.builder()
                .contractId(contract.getId())
                .contractStatus(contract.getContractStatus())
                .contractTemplateId(template != null ? template.getId() : tutorContractProperties.getTemplateCode())
                .templateTitle(template != null ? template.getTitle() : tutorContractProperties.getTemplateTitle())
                .templateContent(context.html())
                .tutorId(contract.getTutorId())
                .tutorFirstName(tutor != null ? tutor.getFirstName() : null)
                .tutorLastName(tutor != null ? tutor.getLastName() : null)
                .tutorEmail(tutor != null ? tutor.getEmail() : null)
                .tutorPhone(tutor != null ? tutor.getPhoneNumber() : null)
                .tutorDob(tutor != null ? tutor.getDateOfBirth() : null)
                .tutorAddress(tutor != null ? tutor.getAddress() : null)
                .createdDate(contract.getCreateDate())
                .signedPdfUrl(contract.getSignedPdfUrl())
                .partyAName(partyA.getName())
                .partyARepresentative(partyA.getRepresentative())
                .partyAAddress(partyA.getAddress())
                .partyAPhone(partyA.getPhone())
                .partyBFullName(variables.getOrDefault("partyB.fullName", ""))
                .partyBBirthYear(variables.getOrDefault("partyB.birthYear", ""))
                .partyBAddress(variables.getOrDefault("partyB.address", ""))
                .partyBPhone(variables.getOrDefault("partyB.phone", ""))
                .contractNumber(variables.getOrDefault("contract.number", ""))
                .contractDate(variables.getOrDefault("contract.date", ""))
                .contractLocation(variables.getOrDefault("contract.location", ""))
                .contractStartDate(variables.getOrDefault("contract.startDate", ""))
                .contractEndDate(variables.getOrDefault("contract.endDate", ""))
                .contractSubjects(variables.getOrDefault("contract.subjects", ""))
                .contractClass(variables.getOrDefault("contract.class", ""))
                .contractStudentName(variables.getOrDefault("contract.studentName", ""))
                .contractSchedule(variables.getOrDefault("contract.schedule", ""))
                .contractRate(variables.getOrDefault("contract.rate", ""))
                .contractValue(resolvedValue != null ? resolvedValue.toPlainString() : variables.getOrDefault("contract.rate", ""))
                .paymentAccount(resolvedPaymentAccount)
                .contractEffectiveDate(formatDate(effectiveDate))
                .contractExpirationDate(formatDate(expirationDate))
                .signatureUrls(context.signatureUrls())
                .skipRegistrationStep(isTutorRegistered)
                .build();
    }

    @Override
    @Transactional
    public ContractSigningViewDTO enrichAfterTutorSign(String contractId,
                                                       BigDecimal contractValue,
                                                       String paymentAccount,
                                                       LocalDateTime effectiveDate,
                                                       LocalDateTime endDate) {
        Contract contract = contractRepository.findById(contractId)
                .orElseThrow(() -> new BusinessException(HttpStatus.NOT_FOUND.value(),
                        "Không tìm thấy hợp đồng: " + contractId,
                        HttpStatus.NOT_FOUND));
        TutorSubscription currentSubscription = tutorSubscriptionRepository.findCurrentByTutorId(contract.getTutorId()).orElse(null);

        BigDecimal resolvedValue = contractValue != null ? contractValue : resolveContractValue(contract, currentSubscription);
        String resolvedAccount = StringUtils.hasText(paymentAccount) ? paymentAccount : resolvePaymentAccount(contract);
        LocalDateTime resolvedEffective = effectiveDate != null ? effectiveDate : resolveEffectiveDate(contract, currentSubscription);
        LocalDateTime resolvedEnd = endDate != null ? endDate : resolveExpirationDate(contract, currentSubscription);

        if (resolvedValue != null) {
            contract.setContractRate(resolvedValue);
        }
        if (StringUtils.hasText(resolvedAccount)) {
            contract.setPaymentAccount(resolvedAccount);
        }
        if (resolvedEffective != null) {
            contract.setStartDate(resolvedEffective);
            contract.setEffectiveDate(resolvedEffective);
        }
        if (resolvedEnd != null) {
            contract.setEndDate(resolvedEnd);
            contract.setExpiresAt(resolvedEnd);
        }
        contract.setLastModifiedDate(LocalDateTime.now(DateTimeConstant.VIETNAM_ZONE_ID));
        contractRepository.save(contract);

        createSignedVersionIfMissing(contract, "TUTOR");
        return getContractForSigning(contractId);
    }

    @Override
    @Transactional
    public ContractVersion createSignedVersion(String contractId, String lockedBy) {
        Contract contract = contractRepository.findById(contractId)
                .orElseThrow(() -> new BusinessException(HttpStatus.NOT_FOUND.value(),
                        "Không tìm thấy hợp đồng: " + contractId,
                        HttpStatus.NOT_FOUND));
        return createSignedVersionIfMissing(contract, lockedBy);
    }

    private ContractVersion createSignedVersionIfMissing(Contract contract, String lockedBy) {
        if (!StringUtils.hasText(contract.getSignedPdfUrl())) {
            return null;
        }
        var versions = contractVersionRepository.findByContractId(contract.getId());
        // Ưu tiên khóa phiên bản mới nhất nếu đang mở, tránh nhân đôi phiên bản
        var latestVersion = versions.stream()
                .max(Comparator.comparing(ContractVersion::getVersionNo, Comparator.nullsLast(Comparator.naturalOrder())));
        if (latestVersion.isPresent() && !latestVersion.get().isLocked()) {
            ContractVersion v = latestVersion.get();
            v.setContentPdfUrl(contract.getSignedPdfUrl());
            v.setLocked(true);
            v.setLockedAt(LocalDateTime.now(DateTimeConstant.VIETNAM_ZONE_ID));
            v.setLockedBy(StringUtils.hasText(lockedBy) ? lockedBy : "SYSTEM");
            contractVersionRepository.save(v);
            contract.setLatestVersionId(v.getId());
            contract.setLastModifiedDate(LocalDateTime.now(DateTimeConstant.VIETNAM_ZONE_ID));
            contractRepository.save(contract);
            return v;
        }

        int nextVersionNo = versions.stream()
                .map(ContractVersion::getVersionNo)
                .max(Comparator.naturalOrder())
                .orElse(0) + 1;
        ContractVersion version = ContractVersion.builder()
                .id(UUID.randomUUID().toString())
                .contractId(contract.getId())
                .versionNo(nextVersionNo)
                .contentHtml(contractDocumentService.renderHtml(contract.getId()))
                .contentPdfUrl(contract.getSignedPdfUrl())
                .locked(true)
                .lockedAt(LocalDateTime.now(DateTimeConstant.VIETNAM_ZONE_ID))
                .lockedBy(StringUtils.hasText(lockedBy) ? lockedBy : "SYSTEM")
                .createdAt(LocalDateTime.now(DateTimeConstant.VIETNAM_ZONE_ID))
                .build();
        contractVersionRepository.save(version);
        contract.setLatestVersionId(version.getId());
        contract.setLastModifiedDate(LocalDateTime.now(DateTimeConstant.VIETNAM_ZONE_ID));
        contractRepository.save(contract);
        return version;
    }

    private BigDecimal resolveContractValue(Contract contract, TutorSubscription subscription) {
        if (contract.getContractRate() != null) {
            return contract.getContractRate();
        }
        if (subscription != null && subscription.getPriceSnapshot() != null) {
            return subscription.getPriceSnapshot();
        }
        return BigDecimal.valueOf(1_000_000);
    }

    private String resolvePaymentAccount(Contract contract) {
        if (StringUtils.hasText(contract.getPaymentAccount())) {
            return contract.getPaymentAccount();
        }
        if (StringUtils.hasText(defaultPaymentAccount)) {
            return defaultPaymentAccount;
        }
        return "123456";
    }

    private LocalDateTime resolveEffectiveDate(Contract contract, TutorSubscription subscription) {
        if (contract.getEffectiveDate() != null) {
            return contract.getEffectiveDate();
        }
        if (contract.getStartDate() != null) {
            return contract.getStartDate();
        }
        if (subscription != null && subscription.getStartAt() != null) {
            return LocalDateTime.ofInstant(subscription.getStartAt(), DateTimeConstant.VIETNAM_ZONE_ID);
        }
        return LocalDateTime.now(DateTimeConstant.VIETNAM_ZONE_ID);
    }

    private LocalDateTime resolveDate(LocalDateTime original, Instant subscriptionInstant, LocalDateTime fallbackNow) {
        if (subscriptionInstant != null) {
            return LocalDateTime.ofInstant(subscriptionInstant, DateTimeConstant.VIETNAM_ZONE_ID);
        }
        if (original != null) {
            return original;
        }
        return fallbackNow;
    }

    private LocalDateTime resolveExpirationDate(Contract contract, TutorSubscription subscription) {
        if (contract.getEndDate() != null) {
            return contract.getEndDate();
        }
        if (contract.getExpiresAt() != null) {
            return contract.getExpiresAt();
        }
        if (subscription != null && subscription.getEndAt() != null) {
            return LocalDateTime.ofInstant(subscription.getEndAt(), DateTimeConstant.VIETNAM_ZONE_ID);
        }
        return null;
    }

    private String formatDate(LocalDateTime date) {
        if (date == null) {
            return null;
        }
        return DATE_FORMATTER.format(date);
    }

    @Override
    public TutorContractStatusDTO getTutorContractStatus(String tutorId) {
        return contractRepository.findSignedContractByTutorId(tutorId)
                .map(signedContract -> TutorContractStatusDTO.builder()
                        .status(signedContract.getContractStatus())
                        .contractId(signedContract.getId())
                        .tutorId(tutorId)
                        .build()
                )
                .orElse(TutorContractStatusDTO.builder()
                        .status("draft")
                        .tutorId(tutorId)
                        .contractId(null)
                        .build()
                );
    }

    @Override
    @Transactional
    public AdminContractDTO createNewContract(CreateContractCommandDTO command) {
        validateCreateCommand(command);
        ensureTutorExists(command.getTutorId());
        ensureTemplateExists(command.getContractTemplateId());
        var now = LocalDateTime.now(DateTimeConstant.VIETNAM_ZONE_ID);
        TutorSubscription currentSub = tutorSubscriptionRepository.findCurrentByTutorId(command.getTutorId()).orElse(null);
        var contract = Contract.builder()
                .id(UUID.randomUUID().toString())
                .adminId(command.getAdminId())
                .tutorId(command.getTutorId())
                .contractTemplateId(command.getContractTemplateId())
                .title(command.getTitle().trim())
                .code(generateContractCode())
                .contractType(command.getContractType())
                .counterpartyId(command.getCounterpartyId())
                .startDate(resolveDate(command.getStartDate(), currentSub != null ? currentSub.getStartAt() : null, now))
                .endDate(resolveDate(command.getEndDate(), currentSub != null ? currentSub.getEndAt() : null, null))
                .effectiveDate(resolveDate(command.getEffectiveDate(), currentSub != null ? currentSub.getStartAt() : null, now))
                .expiresAt(resolveDate(command.getExpiresAt(), currentSub != null ? currentSub.getEndAt() : null, null))
                .contractRate(command.getContractRate())
                .paymentTerm(command.getPaymentTerm())
                .paymentAccount(command.getPaymentAccount())
                .contractStatus(ContractStatus.DRAFT.toLegacyValue())
                .adminNotes(command.getAdminNotes())
                .createBy(command.getAdminId())
                .createDate(now)
                .lastModifiedBy(command.getAdminId())
                .lastModifiedDate(now)
                .workflowLock(false)
                .isDeleted(false)
                .build();

        var saved = contractRepository.save(contract);
        var version = createInitialVersion(saved, command.getContentHtml());
        saved.setLatestVersionId(version.getId());
        saved.setLastModifiedDate(now);
        saved = contractRepository.save(saved);

        recordHistory(saved, version, HISTORY_ACTION_CREATE, command.getAdminId(), null);
        return enrichDetail(saved);
    }

    private TutorSubscription ensureValidSubscription(String tutorId) {
        TutorSubscription currentSubscription = tutorSubscriptionSupporter.resolveSubscriptionForRenewal(tutorId);
        if (currentSubscription.getStatus() != TutorSubscriptionStatus.EXPIRED) {
            throw new BusinessException(HttpStatus.BAD_REQUEST.value(),
                    "Chỉ có thể tái ký hợp đồng khi gói đăng ký của gia sư đã hết hạn.",
                    HttpStatus.BAD_REQUEST);
        }
        return currentSubscription;
    }

    private void unbanTutor(String tutorId) {
        Optional<Tutor> tutorOpt = tutorRepository.getUserById(tutorId);
        if (tutorOpt.isEmpty()) {
            return;
        }
        Tutor tutor = tutorOpt.get();
        Status previousStatus = tutor.getStatus();
        if (previousStatus == Status.ACTIVE) {
            return;
        }
        tutor.setStatus(Status.ACTIVE);
        tutorRepository.save(tutor);
        if (tutor.getAccountId() != null) {
            keycloakAdminPort.setEnabled(tutor.getAccountId(), true);
        }
        tutorStatusChangeNotifier.notifyStatusChange(
                tutor,
                previousStatus,
                Status.ACTIVE,
                "Tài khoản đã được mở khóa.<br>"
        );
    }

    private void notifyTutorForSigning(Contract contract) {
        if (contract == null || notificationEmailPort.isEmpty()) {
            return;
        }
        tutorRepository.getUserById(contract.getTutorId()).ifPresent(tutor -> {
            String email = tutor.getEmail();
            if (!StringUtils.hasText(email)) {
                return;
            }
            String signLink = buildSignLink(contract.getId(), email);
            String subject = "[Edufy] Vui lòng ký lại hợp đồng";
            String body = """
                    <html>
                      <body style="font-family:Arial,sans-serif;">
                        <p>Xin chào %s,</p>
                        <p>Hợp đồng của bạn đã được tạo lại. Vui lòng ký để kích hoạt.</p>
                        <p>
                          <a href="%s" style="background:#16a34a;color:white;padding:10px 16px;border-radius:6px;text-decoration:none;">Ký hợp đồng</a>
                        </p>
                      </body>
                    </html>
                    """.formatted(
                    firstNonBlank(tutor.getFirstName(), tutor.getUsername()),
                    signLink
            );
            notificationEmailPort.ifPresent(port -> port.sendMail(email, subject, body));
        });
    }

    private String buildSignLink(String contractId, String email) {
        String base = StringUtils.hasText(contractBaseUrl) ? contractBaseUrl : "http://localhost:3000";
        Contract contract = contractRepository.findById(contractId).orElseThrow(() -> new BusinessException(
                HttpStatus.NOT_FOUND.value(),
                "Không tìm thấy hợp đồng: " + contractId,
                HttpStatus.NOT_FOUND
        ));
        String token = contractSignTokenService.ensureToken(contract);
        return base + "/sign/" + contractId + "?email=" + (StringUtils.hasText(email) ? email : "") + "&token=" + token;
    }

    ///
    /// Modified by: khoilnm
    ///
    @Override
    @Transactional
    public AdminContractDTO renewContract(RenewContractCommandDTO command) {
        validateRenewCommand(command);
        var baseContract = contractRepository.findById(command.getBaseContractId())
                .orElseThrow(() -> new BusinessException(HttpStatus.NOT_FOUND.value(),
                        "Contract not found: " + command.getBaseContractId(),
                        HttpStatus.NOT_FOUND));
        ensureTutorExists(baseContract.getTutorId());
//        ensureTemplateExists(firstNonBlank(command.getContractTemplateOverride(), baseContract.getContractTemplateId()));
//
        ensureRenewable(baseContract);
        TutorSubscription subscription = ensureValidSubscription(baseContract.getTutorId());
        subscription = tutorSubscriptionSupporter.renewSubscription(subscription);


        var now = LocalDateTime.now(DateTimeConstant.VIETNAM_ZONE_ID);
        String newTitle = StringUtils.hasText(command.getTitleOverride())
                ? command.getTitleOverride().trim()
                : baseContract.getTitle() + " - Tái ký " + now.getYear();

        var newContract = Contract.builder()
                .id(UUID.randomUUID().toString())
                .adminId(command.getAdminId())
                .tutorId(baseContract.getTutorId())
//                .contractTemplateId(firstNonBlank(command.getContractTemplateOverride(), baseContract.getContractTemplateId()))
                .title(newTitle)
                .code(generateContractCode())
                .contractType(firstNonBlank(command.getContractTypeOverride(), baseContract.getContractType()))
                .counterpartyId(firstNonBlank(command.getCounterpartyOverride(), baseContract.getCounterpartyId()))
                .startDate(subscription.getStartAt() != null
                        ? LocalDateTime.ofInstant(subscription.getStartAt(), DateTimeConstant.VIETNAM_ZONE_ID)
                        : command.getStartDate())
                .endDate(subscription.getEndAt() != null
                        ? LocalDateTime.ofInstant(subscription.getEndAt(), DateTimeConstant.VIETNAM_ZONE_ID)
                        : command.getEndDate())
                .effectiveDate(subscription.getStartAt() != null
                        ? LocalDateTime.ofInstant(subscription.getStartAt(), DateTimeConstant.VIETNAM_ZONE_ID)
                        : command.getEffectiveDate())
                .expiresAt(subscription.getEndAt() != null
                        ? LocalDateTime.ofInstant(subscription.getEndAt(), DateTimeConstant.VIETNAM_ZONE_ID)
                        : command.getExpiresAt())
                .contractRate(command.getContractRate() != null ? command.getContractRate() : baseContract.getContractRate())
                .paymentTerm(firstNonBlank(command.getPaymentTerm(), baseContract.getPaymentTerm()))
                .paymentAccount(firstNonBlank(command.getPaymentAccount(), baseContract.getPaymentAccount()))
                .contractStatus(ContractStatus.DRAFT.toLegacyValue())
                .adminNotes(command.getAdminNotes())
                .createBy(command.getAdminId())
                .createDate(now)
                .lastModifiedBy(command.getAdminId())
                .lastModifiedDate(now)
                .workflowLock(false)
                .isDeleted(false)
                .build();

        var savedContract = contractRepository.save(newContract);
        var version = createInitialVersion(savedContract, command.getContentHtml());
        savedContract.setLatestVersionId(version.getId());
        savedContract = contractRepository.save(savedContract);

        // update base contract status
        var previousStatus = baseContract.getContractStatus();
        baseContract.setPreviousStatus(previousStatus);
        baseContract.setContractStatus(ContractStatus.TERMINATED.toLegacyValue());
        baseContract.setLastModifiedBy(command.getAdminId());
        baseContract.setLastModifiedDate(now);
        contractRepository.save(baseContract);

        recordHistory(savedContract, version, HISTORY_ACTION_CREATE, command.getAdminId(), baseContract.getId());
        recordHistory(baseContract, null, HISTORY_ACTION_UPDATE, command.getAdminId(), savedContract.getId());
        notifyTutorForSigning(savedContract);

        return enrichDetail(savedContract);
    }

    private AdminContractDTO enrichDetail(Contract contract) {
        var dto = adminContractMapper.toDetail(contract);
        boolean renewable = ContractViewHelper.isRenewable(contract, RENEWAL_WINDOW_DAYS);
        dto.setRenewable(renewable);
        dto.setExpiringSoon(ContractViewHelper.isExpiringSoon(contract, RENEWAL_WINDOW_DAYS));
        boolean hasLockedVersion = contractVersionRepository.findLatestLockedVersion(contract.getId()).isPresent();
        dto.setHasLockedVersion(hasLockedVersion);
        dto.setHasSignedPdf(ContractViewHelper.hasSignedPdf(contract));
        dto.setAllowedActions(ContractViewHelper.resolveAllowedActions(contract, hasLockedVersion, renewable));
        dto.setSignedPdfUrl(contract.getSignedPdfUrl());
        return dto;
    }

    private void validateCreateCommand(CreateContractCommandDTO command) {
        requireText(command.getAdminId(), "adminId");
        requireText(command.getTutorId(), "tutorId");
        requireText(command.getContractTemplateId(), "contractTemplateId");
        requireText(command.getTitle(), "title");
        requireText(command.getContractType(), "contractType");
        requireText(command.getCounterpartyId(), "counterpartyId");
        requireText(command.getPaymentTerm(), "paymentTerm");
        requireText(command.getPaymentAccount(), "paymentAccount");
        requirePositive(command.getContractRate(), "contractRate");
        requireDate(command.getStartDate(), "startDate");
        requireDate(command.getEndDate(), "endDate");
        requireDate(command.getEffectiveDate(), "effectiveDate");
        requireDate(command.getExpiresAt(), "expiresAt");
        ensureDateOrder(command.getStartDate(), command.getEndDate(), command.getEffectiveDate(), command.getExpiresAt());
    }

    private void validateRenewCommand(RenewContractCommandDTO command) {
        requireText(command.getAdminId(), "adminId");
        requireText(command.getBaseContractId(), "baseContractId");
        requireDate(command.getStartDate(), "startDate");
        requireDate(command.getEndDate(), "endDate");
        requireDate(command.getEffectiveDate(), "effectiveDate");
        requireDate(command.getExpiresAt(), "expiresAt");
        if (command.getContractRate() != null) {
            requirePositive(command.getContractRate(), "contractRate");
        }
        ensureDateOrder(command.getStartDate(), command.getEndDate(), command.getEffectiveDate(), command.getExpiresAt());
    }

    private void ensureRenewable(Contract baseContract) {
        var status = ContractStatus.fromLegacy(baseContract.getContractStatus());
        if (status != ContractStatus.TERMINATED) {
            throw new BusinessException(HttpStatus.BAD_REQUEST.value(),
                    "Chỉ có thể tái ký hợp đồng đã chấm dứt.",
                    HttpStatus.BAD_REQUEST);
        }
    }

    private ContractVersion createInitialVersion(Contract contract, String providedHtml) {
        String content = StringUtils.hasText(providedHtml)
                ? providedHtml
                : contractDocumentService.renderHtml(contract.getId());
        var version = ContractVersion.builder()
                .id(UUID.randomUUID().toString())
                .contractId(contract.getId())
                .versionNo(1)
                .contentHtml(content)
                .locked(false)
                .checksum(UUID.randomUUID().toString())
                .createdAt(LocalDateTime.now(DateTimeConstant.VIETNAM_ZONE_ID))
                .build();
        return contractVersionRepository.save(version);
    }

    private void recordHistory(Contract contract, ContractVersion version, String actionType, String actorId, String linkedContractId) {
        String normalizedStatus = ContractStatus.fromLegacy(contract.getContractStatus()).toLegacyValue();
        if (normalizedStatus.length() > 20) {
            normalizedStatus = normalizedStatus.substring(0, 20);
        }
        var history = ContractHistory.builder()
                .id(UUID.randomUUID().toString())
                .contractId(contract.getId())
                .versionNo(version != null ? version.getVersionNo() : null)
                .actionType(actionType)
                .status(normalizedStatus)
                .contractSnapshot(buildSnapshot(contract, linkedContractId))
                .startDate(contract.getStartDate())
                .endDate(contract.getEndDate())
                .lastModifiedDate(contract.getLastModifiedDate())
                .lastModifiedBy(contract.getLastModifiedBy())
                .deleted(false)
                .createdBy(actorId)
                .createdDate(LocalDateTime.now(DateTimeConstant.VIETNAM_ZONE_ID))
                .build();
        contractHistoryRepository.save(history);
    }

    private String buildSnapshot(Contract contract, String linkedContractId) {
        Map<String, Object> snapshot = new HashMap<>();
        snapshot.put("contractId", contract.getId());
        snapshot.put("title", contract.getTitle());
        snapshot.put("code", contract.getCode());
        snapshot.put("tutorId", contract.getTutorId());
        snapshot.put("contractTemplateId", contract.getContractTemplateId());
        snapshot.put("contractType", contract.getContractType());
        snapshot.put("counterpartyId", contract.getCounterpartyId());
        snapshot.put("startDate", contract.getStartDate());
        snapshot.put("endDate", contract.getEndDate());
        snapshot.put("effectiveDate", contract.getEffectiveDate());
        snapshot.put("expiresAt", contract.getExpiresAt());
        snapshot.put("contractRate", contract.getContractRate());
        snapshot.put("paymentTerm", contract.getPaymentTerm());
        snapshot.put("paymentAccount", contract.getPaymentAccount());
        snapshot.put("adminNotes", contract.getAdminNotes());
        snapshot.put("linkedContractId", linkedContractId);
        try {
            return objectMapper.writeValueAsString(snapshot);
        } catch (JsonProcessingException e) {
            throw new IllegalStateException("Unable to serialize contract snapshot", e);
        }
    }

    private void requireText(String value, String field) {
        if (!StringUtils.hasText(value)) {
            throw new BusinessException(HttpStatus.BAD_REQUEST.value(),
                    "Trường " + field + " là bắt buộc.",
                    HttpStatus.BAD_REQUEST);
        }
    }

    private void requireDate(LocalDateTime value, String field) {
        if (value == null) {
            throw new BusinessException(HttpStatus.BAD_REQUEST.value(),
                    "Trường " + field + " là bắt buộc.",
                    HttpStatus.BAD_REQUEST);
        }
    }

    private void requirePositive(BigDecimal value, String field) {
        if (value == null || value.signum() < 0) {
            throw new BusinessException(HttpStatus.BAD_REQUEST.value(),
                    "Trường " + field + " phải lớn hơn hoặc bằng 0.",
                    HttpStatus.BAD_REQUEST);
        }
    }

    private void ensureDateOrder(LocalDateTime start, LocalDateTime end, LocalDateTime effective, LocalDateTime expires) {
        if (end.isBefore(start)) {
            throw new BusinessException(HttpStatus.BAD_REQUEST.value(),
                    "Ngày kết thúc phải sau ngày bắt đầu.",
                    HttpStatus.BAD_REQUEST);
        }
        if (effective.isBefore(start)) {
            throw new BusinessException(HttpStatus.BAD_REQUEST.value(),
                    "Ngày hiệu lực không được trước ngày bắt đầu.",
                    HttpStatus.BAD_REQUEST);
        }
        if (expires.isBefore(effective)) {
            throw new BusinessException(HttpStatus.BAD_REQUEST.value(),
                    "Ngày hết hạn phải sau ngày hiệu lực.",
                    HttpStatus.BAD_REQUEST);
        }
    }

    private void ensureTutorExists(String tutorId) {
        if (!StringUtils.hasText(tutorId)) {
            throw new BusinessException(HttpStatus.BAD_REQUEST.value(),
                    "Thiếu thông tin gia sư.",
                    HttpStatus.BAD_REQUEST);
        }
        tutorRepository.getUserById(tutorId)
                .orElseThrow(() -> new BusinessException(HttpStatus.NOT_FOUND.value(),
                        "Không tìm thấy gia sư: " + tutorId,
                        HttpStatus.NOT_FOUND));
    }

    private void ensureTemplateExists(String templateId) {
        if (!StringUtils.hasText(templateId)) {
            throw new BusinessException(HttpStatus.BAD_REQUEST.value(),
                    "Thiếu thông tin mẫu hợp đồng.",
                    HttpStatus.BAD_REQUEST);
        }
        templateRepo.findById(templateId)
                .orElseThrow(() -> new BusinessException(HttpStatus.NOT_FOUND.value(),
                        "Không tìm thấy mẫu hợp đồng: " + templateId,
                        HttpStatus.NOT_FOUND));
    }

    private String generateContractCode() {
        return "CON-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase();
    }

    private String firstNonBlank(String candidate, String fallback) {
        return StringUtils.hasText(candidate) ? candidate : fallback;
    }
}
