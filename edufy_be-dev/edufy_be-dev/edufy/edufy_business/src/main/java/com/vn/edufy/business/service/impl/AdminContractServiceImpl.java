package com.vn.edufy.business.service.impl;

import com.vn.common_core.exception.BusinessException;
import com.vn.edufy.business.domain.Contract;
import com.vn.edufy.business.domain.ContractHistory;
import com.vn.edufy.business.dto.contract.*;
import com.vn.edufy.common.constant.DateTimeConstant;
import com.vn.edufy.common.enums.contract.ContractActivityAction;
import com.vn.edufy.business.domain.ContractActivityLog;
import com.vn.edufy.common.enums.contract.ContractStatus;
import com.vn.edufy.business.domain.ContractVersion;
import com.vn.edufy.business.dto.contract.ContractVersionLockCommandDTO;
import com.vn.edufy.business.mapper.AdminContractMapper;
import com.vn.edufy.business.repository.ContractActivityLogRepository;
import com.vn.edufy.business.repository.ContractHistoryRepository;
import com.vn.edufy.business.repository.ContractRepository;
import com.vn.edufy.business.repository.ContractVersionRepository;
import com.vn.edufy.business.repository.TutorSubscriptionRepository;
import com.vn.edufy.business.service.AdminContractService;
import com.vn.edufy.business.service.handler.ContractViewHelper;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.core.type.TypeReference;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.time.LocalDateTime;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.UUID;
import java.time.Instant;

@Service
@Slf4j
@RequiredArgsConstructor
public class AdminContractServiceImpl implements AdminContractService {

    private static final int RENEWAL_WINDOW_DAYS = 30;

    private final ContractRepository contractRepository;
    private final ContractVersionRepository contractVersionRepository;
    private final ContractActivityLogRepository activityLogRepository;
    private final ContractHistoryRepository contractHistoryRepository;
    private final AdminContractMapper mapper;
    private final ObjectMapper objectMapper;
    private final TutorRenewRequestCache tutorRenewRequestCache;
    private final TutorSubscriptionRepository tutorSubscriptionRepository;

    @Override
    @Transactional
    public AdminContractDTO create(AdminContractDTO contractDTO) {
        String actorId = requireActor(contractDTO.getCreatedBy(), "create contract");
        var now = LocalDateTime.now(DateTimeConstant.VIETNAM_ZONE_ID);
        var contract = Contract.builder()
                .id(UUID.randomUUID().toString())
                .adminId(actorId)
                .contractTemplateId(contractDTO.getContractTemplateId())
                .tutorId(contractDTO.getTutorId())
                .counterpartyId(contractDTO.getCounterpartyId())
                .title(contractDTO.getTitle())
                .code(generateCode())
                .contractType("STANDARD")
                .contractStatus(ContractStatus.DRAFT.toLegacyValue())
                .startDate(resolveDateWithSubscription(contractDTO.getTutorId(), contractDTO.getStartDate(), true))
                .endDate(resolveDateWithSubscription(contractDTO.getTutorId(), contractDTO.getEndDate(), false))
                .contractRate(contractDTO.getContractRate())
                .paymentTerm(contractDTO.getPaymentTerm())
                .paymentAccount(contractDTO.getPaymentAccount())
                .effectiveDate(resolveDateWithSubscription(contractDTO.getTutorId(), contractDTO.getEffectiveDate(), true))
                .expiresAt(resolveDateWithSubscription(contractDTO.getTutorId(), contractDTO.getExpiresAt(), false))
                .adminNotes(contractDTO.getAdminNotes())
                .createBy(actorId)
                .createDate(now)
                .lastModifiedBy(actorId)
                .lastModifiedDate(now)
                .workflowLock(false)
                .isDeleted(false)
                .build();

        var saved = contractRepository.save(contract);
        recordActivity(saved.getId(), actorId, ContractActivityAction.CREATE, "Contract created");
        recordHistorySnapshot(saved, actorId, "create");
        return enrichDetail(saved, mapper.toDetail(saved));
    }

    private LocalDateTime resolveDateWithSubscription(String tutorId, LocalDateTime fallback, boolean useStart) {
        return tutorSubscriptionRepository.findCurrentByTutorId(tutorId)
                .map(sub -> {
                    Instant instant = useStart ? sub.getStartAt() : sub.getEndAt();
                    if (instant == null) {
                        return fallback;
                    }
                    return LocalDateTime.ofInstant(instant, DateTimeConstant.VIETNAM_ZONE_ID);
                })
                .orElse(fallback);
    }

    @Override
    @Transactional
    public AdminContractDTO update(AdminContractDTO contractDTO) {
        var contract = contractRepository.findById(contractDTO.getId())
                .orElseThrow(() -> notFound(contractDTO.getId()));
        String actorId = requireActor(contractDTO.getUpdatedBy(), "update contract");

        var currentStatus = ContractStatus.fromLegacy(contract.getContractStatus());
        if (!(currentStatus == ContractStatus.DRAFT || currentStatus == ContractStatus.REJECTED || currentStatus == ContractStatus.SUSPENDED)) {
            throw new BusinessException(HttpStatus.BAD_REQUEST.value(),
                    "Only draft, rejected or suspended contracts can be edited.",
                    HttpStatus.BAD_REQUEST);
        }

        ensureDateOrder(contractDTO.getStartDate(), contractDTO.getEndDate(), contractDTO.getEffectiveDate(), contractDTO.getExpiresAt());
        contract.setTitle(contractDTO.getTitle());
        contract.setCounterpartyId(contractDTO.getCounterpartyId());
        contract.setContractRate(contractDTO.getContractRate());
        contract.setPaymentTerm(contractDTO.getPaymentTerm());
        contract.setPaymentAccount(contractDTO.getPaymentAccount());
        contract.setEffectiveDate(contractDTO.getEffectiveDate());
        contract.setExpiresAt(contractDTO.getExpiresAt());
        contract.setStartDate(contractDTO.getStartDate());
        contract.setEndDate(contractDTO.getEndDate());
        contract.setAdminNotes(contractDTO.getAdminNotes());
        contract.setLastModifiedBy(actorId);
        contract.setLastModifiedDate(LocalDateTime.now(DateTimeConstant.VIETNAM_ZONE_ID));

        var saved = contractRepository.save(contract);
        recordActivity(saved.getId(), actorId, ContractActivityAction.UPDATE, "Contract updated");
        recordHistorySnapshot(saved, actorId, "update");
        return enrichDetail(saved, mapper.toDetail(saved));
    }

    @Override
    @Transactional(readOnly = true)
    public AdminContractDTO get(String contractId) {
        var contract = contractRepository.findById(contractId)
                .orElseThrow(() -> notFound(contractId));
        return enrichDetail(contract, mapper.toDetail(contract));
    }

    @Override
    @Transactional(readOnly = true)
    public Page<AdminContractDTO> search(AdminContractSearchCriteriaDTO criteria, Pageable pageable) {
        return contractRepository.search(criteria, pageable)
                .map(contract -> {
                    var summary = mapper.toSummary(contract);
                    return enrichSummary(contract, summary, criteria);
                });
    }

    @Override
    @Transactional
    public ContractVersion createVersion(ContractVersionCreateCommandDTO command) {
        String actorId = requireActor(command.getAuthorId(), "create contract version");
        var contract = contractRepository.findById(command.getContractId())
                .orElseThrow(() -> notFound(command.getContractId()));

        var existing = contractVersionRepository.findByContractId(contract.getId());
        int nextVersionNo = existing.stream()
                .map(ContractVersion::getVersionNo)
                .filter(Objects::nonNull)
                .max(Comparator.naturalOrder())
                .map(v -> v + 1)
                .orElse(1);

        var version = ContractVersion.builder()
                .id(UUID.randomUUID().toString())
                .contractId(contract.getId())
                .versionNo(nextVersionNo)
                .contentHtml(command.getContentHtml())
                .locked(false)
                .checksum(UUID.randomUUID().toString())
                .createdAt(LocalDateTime.now(DateTimeConstant.VIETNAM_ZONE_ID))
                .build();

        var saved = contractVersionRepository.save(version);
        recordActivity(contract.getId(), actorId, ContractActivityAction.UPDATE,
                "New contract version " + nextVersionNo + " created");
        return saved;
    }

    @Override
    @Transactional
    public ContractVersion lockVersion(ContractVersionLockCommandDTO command) {
        String actorId = requireActor(command.getLockedBy(), "lock contract version");
        var version = contractVersionRepository.findById(command.getVersionId())
                .orElseThrow(() -> versionNotFound(command.getVersionId()));

        if (version.isLocked()) {
            return version;
        }

        version.setLocked(true);
        version.setLockedAt(LocalDateTime.now(DateTimeConstant.VIETNAM_ZONE_ID));
        version.setLockedBy(actorId);

        var updated = contractVersionRepository.save(version);

        var contract = contractRepository.findById(command.getContractId())
                .orElseThrow(() -> notFound(command.getContractId()));
        contract.setLatestVersionId(updated.getId());
        contract.setLastModifiedBy(actorId);
        contract.setLastModifiedDate(LocalDateTime.now(DateTimeConstant.VIETNAM_ZONE_ID));
        contractRepository.save(contract);

        recordActivity(contract.getId(), actorId, ContractActivityAction.UPDATE,
                "Version " + updated.getVersionNo() + " locked");
        return updated;
    }

    @Override
    @Transactional(readOnly = true)
    public List<ContractVersion> listVersions(String contractId) {
        List<ContractVersion> versions = contractVersionRepository.findByContractId(contractId);
        boolean hasSignedPdf = versions.stream().anyMatch(v -> StringUtils.hasText(v.getContentPdfUrl()));
        if (!hasSignedPdf) {
            var contractOpt = contractRepository.findById(contractId);
            if (contractOpt.isPresent()) {
                var contract = contractOpt.get();
                if (StringUtils.hasText(contract.getSignedPdfUrl())) {
                    var latest = versions.stream()
                            .max(Comparator.comparing(ContractVersion::getVersionNo, Comparator.nullsLast(Comparator.naturalOrder())));
                    if (latest.isPresent() && !latest.get().isLocked()) {
                        ContractVersion v = latest.get();
                        v.setContentPdfUrl(contract.getSignedPdfUrl());
                        v.setLocked(true);
                        v.setLockedAt(LocalDateTime.now(DateTimeConstant.VIETNAM_ZONE_ID));
                        v.setLockedBy("SYSTEM");
                        contractVersionRepository.save(v);
                    } else {
                        int nextNo = versions.stream()
                                .map(ContractVersion::getVersionNo)
                                .max(Comparator.naturalOrder())
                                .orElse(0) + 1;
                        ContractVersion signedVersion = ContractVersion.builder()
                                .id(UUID.randomUUID().toString())
                                .contractId(contractId)
                                .versionNo(nextNo)
                                .contentHtml(contract.getLatestVersionId() != null ? null : contract.getSignedPdfUrl())
                                .contentPdfUrl(contract.getSignedPdfUrl())
                                .locked(true)
                                .lockedAt(LocalDateTime.now(DateTimeConstant.VIETNAM_ZONE_ID))
                                .lockedBy("SYSTEM")
                                .createdAt(LocalDateTime.now(DateTimeConstant.VIETNAM_ZONE_ID))
                                .build();
                        contractVersionRepository.save(signedVersion);
                    }
                    contract.setLatestVersionId(contract.getLatestVersionId());
                    contract.setLastModifiedDate(LocalDateTime.now(DateTimeConstant.VIETNAM_ZONE_ID));
                    contractRepository.save(contract);
                    versions = contractVersionRepository.findByContractId(contractId);
                }
            }
        }
        return versions;
    }

    @Override
    @Transactional(readOnly = true)
    public ContractVersion getVersion(String contractId, String versionId) {
        var version = contractVersionRepository.findById(versionId)
                .orElseThrow(() -> versionNotFound(versionId));
        if (!contractId.equals(version.getContractId())) {
            throw new BusinessException(HttpStatus.BAD_REQUEST.value(),
                    "Version does not belong to contract: " + contractId,
                    HttpStatus.BAD_REQUEST);
        }
        return version;
    }

    @Override
    @Transactional(readOnly = true)
    public ContractVersionDiffViewDTO diff(String contractId, String baseVersionId, String compareVersionId) {
        return ContractVersionDiffViewDTO.builder()
                .baseVersionId(baseVersionId)
                .targetVersionId(compareVersionId)
                .diffHtml("<p>Diff generation not implemented yet.</p>")
                .summary("Diff generation not implemented yet.")
                .build();
    }

    @Override
    @Transactional(readOnly = true)
    public List<ContractTimelineEntryDTO> timeline(String contractId) {
        return activityLogRepository.findByContractIdOrderByCreatedAtDesc(contractId)
                .stream()
                .map(mapper::toTimelineEntry)
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public List<ContractHistoryViewDTO> history(String contractId) {
        var histories = contractHistoryRepository.findByContractId(contractId);
        if (histories.isEmpty()) {
            return List.of();
        }

        // Oldest first to compute diffs, then reverse for response
        var sortedAsc = histories.stream()
                .sorted(Comparator.comparing(ContractHistory::getCreatedDate, Comparator.nullsLast(Comparator.naturalOrder())))
                .toList();

        Map<String, Object> previousSnapshot = null;
        var views = new java.util.ArrayList<ContractHistoryViewDTO>();
        for (ContractHistory history : sortedAsc) {
            Map<String, Object> snapshot = parseSnapshot(history.getContractSnapshot());
            Map<String, ContractHistoryViewDTO.FieldChangeDTO> changes = previousSnapshot == null
                    ? Map.of()
                    : computeDiff(previousSnapshot, snapshot);
            views.add(ContractHistoryViewDTO.builder()
                    .id(history.getId())
                    .contractId(history.getContractId())
                    .actionType(history.getActionType())
                    .status(history.getStatus())
                    .createdBy(history.getCreatedBy())
                    .createdDate(history.getCreatedDate())
                    .snapshot(snapshot)
                    .changes(changes)
                    .build());
            previousSnapshot = snapshot;
        }
        java.util.Collections.reverse(views);
        return views;
    }

    private BusinessException notFound(String contractId) {
        return new BusinessException(HttpStatus.NOT_FOUND.value(),
                "Không tìm thấy hợp đồng: " + contractId,
                HttpStatus.NOT_FOUND);
    }

    private BusinessException versionNotFound(String versionId) {
        return new BusinessException(HttpStatus.NOT_FOUND.value(),
                "Không tìm thấy phiên bản hợp đồng: " + versionId,
                HttpStatus.NOT_FOUND);
    }

    private String requireActor(String actorId, String action) {
        if (!StringUtils.hasText(actorId)) {
            throw new BusinessException(HttpStatus.UNAUTHORIZED.value(),
                    "Thiếu thông tin admin để " + action + ".",
                    HttpStatus.UNAUTHORIZED);
        }
        return actorId;
    }

    private void recordActivity(String contractId, String actorId, ContractActivityAction action, String message) {
        var logEntry = ContractActivityLog.builder()
                .id(UUID.randomUUID().toString())
                .contractId(contractId)
                .actorId(actorId)
                .actorRole("ADMIN")
                .action(action)
                .message(message == null ? action.name() : message)
                .metadata(null)
                .createdAt(LocalDateTime.now(DateTimeConstant.VIETNAM_ZONE_ID))
                .build();
        activityLogRepository.save(logEntry);
    }

    private void recordHistorySnapshot(Contract contract, String actorId, String actionType) {
        try {
            var snapshot = buildSnapshot(contract, null);
            String normalizedStatus = ContractStatus.fromLegacy(contract.getContractStatus()).toLegacyValue();
            if (normalizedStatus.length() > 20) {
                normalizedStatus = normalizedStatus.substring(0, 20);
            }
            contractHistoryRepository.save(com.vn.edufy.business.domain.ContractHistory.builder()
                    .id(UUID.randomUUID().toString())
                    .contractId(contract.getId())
                    .versionNo(null)
                    .actionType(actionType)
                    .status(normalizedStatus)
                    .contractSnapshot(snapshot)
                    .startDate(contract.getStartDate())
                    .endDate(contract.getEndDate())
                    .lastModifiedDate(contract.getLastModifiedDate())
                    .lastModifiedBy(contract.getLastModifiedBy())
                    .deleted(false)
                    .createdBy(actorId)
                    .createdDate(LocalDateTime.now(DateTimeConstant.VIETNAM_ZONE_ID))
                    .build());
        } catch (Exception ex) {
            log.warn("Failed to record contract history for {}: {}", contract.getId(), ex.getMessage());
        }
    }

    private Map<String, ContractHistoryViewDTO.FieldChangeDTO> computeDiff(Map<String, Object> previous, Map<String, Object> current) {
        Map<String, ContractHistoryViewDTO.FieldChangeDTO> changes = new HashMap<>();
        Set<String> keys = new java.util.HashSet<>();
        keys.addAll(previous.keySet());
        keys.addAll(current.keySet());

        for (String key : keys) {
            Object oldVal = previous.get(key);
            Object newVal = current.get(key);
            if (!Objects.equals(oldVal, newVal)) {
                changes.put(key, ContractHistoryViewDTO.FieldChangeDTO.builder()
                        .from(oldVal)
                        .to(newVal)
                        .build());
            }
        }
        return changes;
    }

    private Map<String, Object> parseSnapshot(String snapshotJson) {
        if (!StringUtils.hasText(snapshotJson)) {
            return Map.of();
        }
        try {
            return objectMapper.readValue(snapshotJson, new TypeReference<Map<String, Object>>() {});
        } catch (Exception e) {
            log.warn("Could not parse contract snapshot: {}", e.getMessage());
            return Map.of();
        }
    }

    private String buildSnapshot(Contract contract, String linkedContractId) throws JsonProcessingException {
        var snapshot = new java.util.HashMap<String, Object>();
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
        snapshot.put("status", contract.getContractStatus());
        return objectMapper.writeValueAsString(snapshot);
    }

    private boolean isRenewable(Contract contract) {
        return ContractViewHelper.isRenewable(contract, RENEWAL_WINDOW_DAYS);
    }

    private AdminContractDTO enrichDetail(Contract contract, AdminContractDTO dto) {
        boolean hasLockedVersion = contractVersionRepository.findLatestLockedVersion(contract.getId()).isPresent();
        boolean renewable = ContractViewHelper.isRenewable(contract, RENEWAL_WINDOW_DAYS);
        dto.setRenewable(renewable);
        dto.setExpiringSoon(ContractViewHelper.isExpiringSoon(contract, RENEWAL_WINDOW_DAYS));
        dto.setHasLockedVersion(hasLockedVersion);
        dto.setHasSignedPdf(ContractViewHelper.hasSignedPdf(contract));
        dto.setAllowedActions(ContractViewHelper.resolveAllowedActions(contract, hasLockedVersion, renewable));
        dto.setSignedPdfUrl(contract.getSignedPdfUrl());
        dto.setTutorWantRenew(renewable && tutorRenewRequestCache.hasRequest(contract.getTutorId()));
        return dto;
    }

    private AdminContractDTO enrichSummary(Contract contract, AdminContractDTO dto, AdminContractSearchCriteriaDTO criteria) {
        boolean hasLockedVersion = contractVersionRepository.findLatestLockedVersion(contract.getId()).isPresent();
        boolean renewable = ContractViewHelper.isRenewable(contract);
        dto.setRenewable(criteria.getRenewable() && renewable);
        dto.setExpiringSoon(ContractViewHelper.isExpiringSoon(contract, RENEWAL_WINDOW_DAYS));
        dto.setHasLockedVersion(hasLockedVersion);
        dto.setHasSignedPdf(ContractViewHelper.hasSignedPdf(contract));
        dto.setTutorWantRenew(dto.isRenewable() && tutorRenewRequestCache.hasRequest(contract.getTutorId()));
        return dto;
    }

    private String generateCode() {
        return "CON-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase();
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
        if (expires != null && expires.isBefore(effective)) {
            throw new BusinessException(HttpStatus.BAD_REQUEST.value(),
                    "Ngày hết hạn phải sau ngày hiệu lực.",
                    HttpStatus.BAD_REQUEST);
        }
    }
}
