package com.vn.edufy.business.service.impl;

import com.vn.common_core.exception.BusinessException;
import com.vn.edufy.business.config.TutorContractProperties;
import com.vn.edufy.business.domain.Contract;
import com.vn.edufy.business.domain.Tutor;
import com.vn.edufy.business.domain.TutorSubscription;
import com.vn.edufy.business.dto.subscription.EligibilityDTO;
import com.vn.edufy.business.dto.subscription.TutorSubscriptionQRCodeDTO;
import com.vn.edufy.business.port.KeycloakAdminPort;
import com.vn.edufy.business.repository.ContractRepository;
import com.vn.edufy.business.repository.SubscriptionRepository;
import com.vn.edufy.business.repository.TutorSubscriptionRepository;
import com.vn.edufy.business.repository.UserRepository;
import com.vn.edufy.business.repository.SessionRepository;
import com.vn.edufy.business.service.TransactionService;
import com.vn.edufy.business.service.ContractSignTokenService;
import com.vn.edufy.business.service.TutorSubscriptionService;
import com.vn.edufy.common.constant.DateTimeConstant;
import com.vn.edufy.common.enums.contract.ContractStatus;
import com.vn.edufy.common.enums.tutor.Status;
import com.vn.edufy.common.enums.tutor_subscription.EligibilityReasonCode;
import com.vn.edufy.common.enums.tutor_subscription.TutorSubscriptionStatus;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;
import org.springframework.web.util.UriComponentsBuilder;

import java.time.*;
import java.util.Map;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Slf4j
@Service
@RequiredArgsConstructor
public class TutorSubscriptionServiceImpl implements TutorSubscriptionService {
    private static final Map<Integer, Integer> COMPLETION_THRESHOLDS = Map.of(
            3, 5,
            6, 15,
            24, 20
    );

    private final TransactionService transactionService;
    private final SubscriptionRepository subscriptionRepository;
    private final TutorSubscriptionRepository tutorSubscriptionRepository;
    private final ContractLinkGuard contractLinkGuard;
    private final ContractSignTokenService contractSignTokenService;
    private final UserRepository<Tutor> userTutorRepository;
    private final ContractRepository contractRepository;
    private final TutorContractProperties tutorContractProperties;
    private final TutorStatusChangeNotifier tutorStatusChangeNotifier;
    private final SessionRepository sessionRepository;
    private final TutorRenewRequestCache tutorRenewRequestCache;
    private final TutorPaidRenewCache tutorPaidRenewCache;
    private final KeycloakAdminPort keycloakAdminPort;
    @Value("${edufy.contract.url:http://localhost:3000}")
    private String contractBaseUrl;
    @Value("${edufy.api.url:http://localhost:8085}")
    private String apiBaseUrl;


    @Override
    @Transactional
    public TutorSubscriptionQRCodeDTO createPendingPaymentSubscription(String tutorId, String planId) {
        var subscriptionPlan = subscriptionRepository.getSubscriptionPlanById(planId).orElseThrow(() -> new BusinessException(
                HttpStatus.NOT_FOUND.value(),
                "Subscription not found",
                HttpStatus.NOT_FOUND
        ));

        TutorSubscription tutorSubscription = tutorSubscriptionRepository.findPendingPaymentByTutorId(tutorId).orElseGet(() ->
                TutorSubscription.builder()
                        .tutorId(tutorId)
                        .current(false)
                        .status(TutorSubscriptionStatus.PENDING_PAYMENT)
                        .build()
        );
        tutorSubscription.setPlanId(planId);
        tutorSubscription.setStatus(TutorSubscriptionStatus.PENDING_PAYMENT);
        tutorSubscription.setStartAt(null);
        tutorSubscription.setEndAt(null);
        tutorSubscription.setRefundDeadlineAt(null);
        tutorSubscription.setDurationMonthsSnapshot(subscriptionPlan.getDurationMonths());
        tutorSubscription.setWeeklySessionCapSnapshot(subscriptionPlan.getWeeklyMaxSessions());
        tutorSubscription.setBoostWeightSnapshot(subscriptionPlan.getSearchBoostWeight());
        tutorSubscription.setPriceSnapshot(subscriptionPlan.getDepositAmount());
        tutorSubscription.setFirstBookingAt(null);
        tutorSubscription.setRefundNote(null);
        tutorSubscription.setCurrent(false);
        var savedTutorSubscription = tutorSubscriptionRepository.save(tutorSubscription);
        var transaction = transactionService.createTransaction(savedTutorSubscription, subscriptionPlan);
        var qrcode = transactionService.generateDepositQrCode(transaction.getId());
        return TutorSubscriptionQRCodeDTO.builder()
                .tutorSubscription(savedTutorSubscription)
                .qrCodeDTO(qrcode)
                .build();
    }

    @Override
    public EligibilityDTO checkEligibilityForSubscription(String tutorId) {
        var tutorOpt = userTutorRepository.getUserById(tutorId);
        boolean hasAccount = tutorOpt.isPresent() && StringUtils.hasText(tutorOpt.get().getAccountId());

        var current = tutorSubscriptionRepository.findCurrentByTutorId(tutorId); // is_current=1
        boolean hasActiveContract = contractRepository.existsEffectiveContractForTutor(
                tutorId,
                LocalDateTime.now(DateTimeConstant.VIETNAM_ZONE_ID)
        );

        if (hasActiveContract && hasAccount) {
            throw new BusinessException(HttpStatus.CONFLICT.value(),
                    "Gia sư đã có hợp đồng hiệu lực.",
                    HttpStatus.CONFLICT);
        }

        if (hasActiveContract) {
            Instant endAt = current.map(TutorSubscription::getEndAt).orElse(null);
            return new EligibilityDTO(false, EligibilityReasonCode.CONTRACT_ALREADY_SIGNED, endAt);
        }

        if (current.isPresent()) {
            var cs = current.get();
            return new EligibilityDTO(false, EligibilityReasonCode.SUBSCRIPTION_ALREADY_ACTIVE, cs.getEndAt());
        }
        return new EligibilityDTO(true, null, null);
    }

    @Override
    public List<TutorSubscription> getRefundRequests() {
        return tutorSubscriptionRepository.findByStatus(TutorSubscriptionStatus.REFUND_REQUESTED);
    }

    @Override
    @Transactional
    public void confirmRefund(String subscriptionId) {
        TutorSubscription subscription = tutorSubscriptionRepository.getTutorSubscriptionForUpdateById(subscriptionId)
                .orElseThrow(() -> new BusinessException(
                        HttpStatus.NOT_FOUND.value(),
                        "Refund request not found",
                        HttpStatus.NOT_FOUND
                ));
        if (subscription.getStatus() != TutorSubscriptionStatus.REFUND_REQUESTED) {
            throw new BusinessException(
                    HttpStatus.BAD_REQUEST.value(),
                    "Subscription is not in refund requested status",
                    HttpStatus.BAD_REQUEST
            );
        }
        subscription.setStatus(TutorSubscriptionStatus.REFUNDED);
        subscription.setCurrent(false);
        tutorSubscriptionRepository.save(subscription);
    }

    @Override
    @Transactional
    public void expireEndedSubscriptions() {
        Instant now = Instant.now();
        List<TutorSubscription> expired = tutorSubscriptionRepository.findExpiredActiveSubscriptions(now);
        for (TutorSubscription ts : expired) {
            ts.setStatus(TutorSubscriptionStatus.EXPIRED);
            ts.setCurrent(false);
            tutorSubscriptionRepository.save(ts);
            terminateContracts(ts.getTutorId());
            banTutorIfNoCurrentSubscription(ts);
        }
    }

    @Override
    public String requestFreeRenewAndPrepareLink(String tutorId) {
        if (!StringUtils.hasText(tutorId)) {
            throw new BusinessException(HttpStatus.BAD_REQUEST.value(),
                    "Thiếu thông tin gia sư.",
                    HttpStatus.BAD_REQUEST);
        }
        if (tutorPaidRenewCache.isRenewing(tutorId)) {
            throw new BusinessException(HttpStatus.CONFLICT.value(),
                    "Bạn đang trong quá trình tái ký hợp đồng trả phí. Vui lòng hoàn tất trước khi yêu cầu gia hạn miễn phí.",
                    HttpStatus.CONFLICT);
        }
        tutorRenewRequestCache.markRequested(tutorId);
        String base = StringUtils.hasText(contractBaseUrl) ? contractBaseUrl : "http://localhost:3000";
        return base + "/" + tutorId + "/renew-request";
    }

    @Override
    @Transactional
    public String prepareContractSignRedirect(String tutorId, String email) {
        if (!StringUtils.hasText(tutorId)) {
            throw new BusinessException(HttpStatus.BAD_REQUEST.value(),
                    "Thiếu thông tin gia sư.",
                    HttpStatus.BAD_REQUEST);
        }
        Tutor tutor = userTutorRepository.getUserById(tutorId)
                .orElseThrow(() -> new BusinessException(
                        HttpStatus.NOT_FOUND.value(),
                        "Không tìm thấy gia sư.",
                        HttpStatus.NOT_FOUND
                ));
        if (tutorRenewRequestCache.hasRequest(tutorId)) {
            throw new BusinessException(
                    HttpStatus.CONFLICT.value(),
                    "Bạn đã gửi yêu cầu gia hạn miễn phí. Vui lòng chờ phản hồi trước khi tái ký gói mới.",
                    HttpStatus.CONFLICT
            );
        }
        String signLink = createContractSignLink(tutor, email);
        if (!StringUtils.hasText(signLink)) {
            throw new BusinessException(
                    HttpStatus.INTERNAL_SERVER_ERROR.value(),
                    "Không thể tạo link ký hợp đồng.",
                    HttpStatus.INTERNAL_SERVER_ERROR
            );
        }
        tutorPaidRenewCache.markRenewing(tutorId);
        return signLink;
    }

    private void banTutorIfNoCurrentSubscription(TutorSubscription subscription) {
        String tutorId = subscription != null ? subscription.getTutorId() : null;
        if (tutorId == null) {
            return;
        }
        if (tutorSubscriptionRepository.findCurrentByTutorId(tutorId).isPresent()) {
            return;
        }
        Optional<Tutor> tutorOpt = userTutorRepository.getUserById(tutorId);
        if (tutorOpt.isEmpty()) {
            return;
        }
        Tutor tutor = tutorOpt.get();
        Status previousStatus = tutor.getStatus();
        if (previousStatus == Status.BANNED) {
            return;
        }
        tutor.setStatus(Status.BANNED);
        userTutorRepository.save(tutor);
        if (tutor.getAccountId() != null) {
            keycloakAdminPort.setEnabled(tutor.getAccountId(), false);
        }
        tutorStatusChangeNotifier.notifyStatusChange(
                tutor,
                previousStatus,
                Status.BANNED,
                buildExpiredReason(tutor, subscription)
        );
    }

    private String buildExpiredReason(Tutor tutor, TutorSubscription subscription) {
        StringBuilder reason = new StringBuilder("Tài khoản bị khóa do gói đăng ký hết hạn.<br>");
        reason.append(buildContractCta(buildContractSignStarterLink(tutor)));
        if (shouldSuggestFreeRenew(subscription)) {
            reason.append(buildRequestRenewCta(tutor));
        }
        reason.append("<br>Vui lòng chỉ chọn một để gia hạn hợp đồng.");
        return reason.toString();
    }


    private void terminateContracts(String tutorId) {
        if (tutorId == null || tutorId.isBlank()) {
            return;
        }
        var contracts = contractRepository.findEffectiveContractsForTutor(tutorId, LocalDateTime.now(DateTimeConstant.VIETNAM_ZONE_ID));
        if (contracts.isEmpty()) {
            return;
        }
        for (Contract contract : contracts) {
            contract.setPreviousStatus(contract.getContractStatus());
            contract.setContractStatus(ContractStatus.TERMINATED.toLegacyValue());
            contract.setTerminationReason("Subscription expired");
            contract.setWorkflowLock(true);
            contract.setLastModifiedBy("SYSTEM");
            contract.setLastModifiedDate(LocalDateTime.now(DateTimeConstant.VIETNAM_ZONE_ID));
            contractRepository.save(contract);
        }
    }

    private String buildContractCta(String link) {
        if (!StringUtils.hasText(link)) {
            return "";
        }
        return """
                <p>
                  <a href="%s" style="background-color:#16a34a;color:white;padding:10px 16px;border-radius:6px;text-decoration:none;">
                    Ký hợp đồng mới
                  </a>
                </p>
                """.formatted(link);
    }

    private String buildContractSignStarterLink(Tutor tutor) {
        if (tutor == null || !StringUtils.hasText(tutor.getId())) {
            return "";
        }
        String email = tutor.getEmail() != null ? tutor.getEmail() : "";
        return UriComponentsBuilder.fromHttpUrl(apiBaseUrl)
                .path("/v1/tutor/subscription/")
                .path(tutor.getId())
                .path("/contract-sign")
                .queryParam("email", email)
                .toUriString();
    }

    private String buildRequestRenewCta(Tutor tutor) {
        if (tutor == null || !StringUtils.hasText(tutor.getId())) {
            return "";
        }
        String link = apiBaseUrl + "/v1/tutor/subscription/" + tutor.getId() + "/renew-request";
        return """
                <p>
                  <a href="%s" style="background-color:#0ea5e9;color:white;padding:10px 16px;border-radius:6px;text-decoration:none;">
                    Yêu cầu admin gia hạn miễn phí
                  </a>
                </p>
                """.formatted(link);
    }

    private boolean shouldSuggestFreeRenew(TutorSubscription subscription) {
        if (subscription == null) {
            return false;
        }
        Integer duration = subscription.getDurationMonthsSnapshot();
        Instant startAt = subscription.getStartAt();
        Instant endAt = subscription.getEndAt();
        if (duration == null || startAt == null || endAt == null) {
            return false;
        }
        Integer required = COMPLETION_THRESHOLDS.get(duration);
        if (required == null) {
            return false;
        }
        LocalDate startDate = LocalDateTime.ofInstant(startAt, DateTimeConstant.VIETNAM_ZONE_ID).toLocalDate();
        LocalDate endDate = LocalDateTime.ofInstant(endAt, DateTimeConstant.VIETNAM_ZONE_ID).toLocalDate();
        long completedCount = sessionRepository.countCompletedSessions(
                subscription.getTutorId(),
                startDate,
                endDate
        );
        return completedCount < required;
    }

    private String createContractSignLink(Tutor tutor, String emailOverride) {
        if (tutor == null || !StringUtils.hasText(tutor.getId())) {
            return null;
        }
        Contract draft = getOrCreateDraftContract(tutor.getId());
        String token = contractSignTokenService.ensureToken(draft);
        String email = StringUtils.hasText(emailOverride)
                ? emailOverride
                : (tutor.getEmail() != null ? tutor.getEmail() : "");
        String base = StringUtils.hasText(contractBaseUrl) ? contractBaseUrl : "http://localhost:3000";
        return base + "/sign/" + draft.getId() + "?email=" + email + "&token=" + token;
    }

    private Contract getOrCreateDraftContract(String tutorId) {
        Optional<Contract> existingDraft = contractRepository.findLatestByTutorIdAndContractStatus(
                tutorId,
                ContractStatus.DRAFT.toLegacyValue()
        );
        if (existingDraft.isPresent()) {
            return existingDraft.get();
        }

        Optional<Contract> signedContract = contractRepository.findSignedContractByTutorId(tutorId);
        if (signedContract.isPresent()) {
            Contract contract = signedContract.get();
            if (isEffective(contract)) {
                return contract;
            }
        }

        return createDraftContract(tutorId);
    }

    private boolean isEffective(Contract contract) {
        if (contract == null) {
            return false;
        }
        LocalDateTime now = LocalDateTime.now(DateTimeConstant.VIETNAM_ZONE_ID);
        boolean notStarted = contract.getStartDate() != null && contract.getStartDate().isAfter(now);
        boolean expired = contract.getEndDate() != null && contract.getEndDate().isBefore(now);
        return !notStarted && !expired && ContractStatus.fromLegacy(contract.getContractStatus()) == ContractStatus.SIGNED;
    }

    private Contract createDraftContract(String tutorId) {
        LocalDateTime now = LocalDateTime.now(DateTimeConstant.VIETNAM_ZONE_ID);
        Optional<TutorSubscription> currentSubOpt = tutorSubscriptionRepository.findCurrentByTutorId(tutorId);
        Integer durationMonths = tutorContractProperties.getContractDefaults().getDurationMonths();
        Optional<Contract> baseContractOpt = contractRepository.findSignedContractByTutorId(tutorId);

        LocalDateTime startDate = currentSubOpt
                .map(sub -> LocalDateTime.ofInstant(sub.getStartAt(), DateTimeConstant.VIETNAM_ZONE_ID))
                .orElseGet(() -> baseContractOpt.map(Contract::getExpiresAt).orElse(now));
        LocalDateTime endDate = currentSubOpt
                .map(sub -> LocalDateTime.ofInstant(sub.getEndAt(), DateTimeConstant.VIETNAM_ZONE_ID))
                .orElseGet(() -> durationMonths != null ? startDate.plusMonths(durationMonths) : null);

        Contract contract = Contract.builder()
                .id(UUID.randomUUID().toString())
                .adminId(baseContractOpt.map(Contract::getAdminId).orElse(null))
                .tutorId(tutorId)
                .contractTemplateId(null)
                .title(baseContractOpt.map(Contract::getTitle).orElse(tutorContractProperties.getTemplateTitle()))
                .code(generateContractCode())
                .contractType(baseContractOpt.map(Contract::getContractType).orElse(tutorContractProperties.getTemplateCode()))
                .counterpartyId(baseContractOpt.map(Contract::getCounterpartyId).orElse(null))
                .startDate(startDate)
                .endDate(endDate)
                .effectiveDate(startDate)
                .expiresAt(endDate)
                .contractRate(baseContractOpt.map(Contract::getContractRate).orElse(null))
                .paymentTerm(baseContractOpt.map(Contract::getPaymentTerm).orElse(null))
                .paymentAccount(baseContractOpt.map(Contract::getPaymentAccount).orElse(null))
                .createDate(now)
                .contractStatus(ContractStatus.DRAFT.toLegacyValue())
                .lastModifiedBy("system")
                .lastModifiedDate(now)
                .isDeleted(false)
                .build();
        return contractRepository.save(contract);
    }

    private String generateContractCode() {
        String dateStr = java.time.LocalDate.now().format(java.time.format.DateTimeFormatter.ofPattern("yyyyMMdd"));
        String random = UUID.randomUUID().toString().replace("-", "").substring(0, 6).toUpperCase();
        return "HĐGS-" + dateStr + "-" + random;
    }
}
