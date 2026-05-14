package com.vn.edufy.business.service.impl;

import com.vn.common_core.exception.BusinessException;
import com.vn.edufy.business.domain.Contract;
import com.vn.edufy.business.dto.contract.*;
import com.vn.edufy.common.enums.contract.ContractActivityAction;
import com.vn.edufy.common.enums.contract.ContractStatus;
import com.vn.edufy.business.domain.ContractVersion;
import com.vn.edufy.business.dto.contract.AdminContractApprovalCommandDTO;
import com.vn.edufy.business.mapper.AdminContractMapper;
import com.vn.edufy.business.repository.ContractActivityLogRepository;
import com.vn.edufy.business.repository.ContractRepository;
import com.vn.edufy.business.repository.ContractVersionRepository;
import com.vn.edufy.business.service.ContractWorkflowService;
import com.vn.edufy.business.service.handler.ContractViewHelper;
import com.vn.edufy.common.constant.DateTimeConstant;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.time.LocalDateTime;
import java.util.Arrays;

@Service
@Slf4j
@RequiredArgsConstructor
public class ContractWorkflowServiceImpl implements ContractWorkflowService {

    private static final int RENEWAL_WINDOW_DAYS = 30;

    private final ContractRepository contractRepository;
    private final ContractVersionRepository contractVersionRepository;
    private final ContractActivityLogRepository activityLogRepository;
    private final AdminContractMapper mapper;

    @Override
    @Transactional
    public AdminContractDTO submit(AdminContractSubmitCommandDTO command) {
        String actorId = requireActor(command.getSubmittedBy(), "gửi duyệt hợp đồng");
        var contract = fetchContract(command.getContractId());
        assertStatus(contract, "gửi duyệt hợp đồng", ContractStatus.DRAFT, ContractStatus.REJECTED, ContractStatus.SUSPENDED);
        var version = fetchVersion(contract, command.getVersionId());
        if (!version.isLocked()) {
            throw invalidState("Vui lòng khóa phiên bản trước khi gửi duyệt.");
        }
        if (!StringUtils.hasText(contract.getLatestVersionId())) {
            contract.setLatestVersionId(version.getId());
        }

        contract.setPreviousStatus(contract.getContractStatus());
        contract.setContractStatus(ContractStatus.PENDING.toLegacyValue());
        contract.setWorkflowLock(true);
        contract.setSubmittedAt(LocalDateTime.now(DateTimeConstant.VIETNAM_ZONE_ID));
        contract.setApprovedAt(null);
        contract.setRejectedReason(null);
        contract.setLatestVersionId(version.getId());
        contract.setLastModifiedBy(actorId);
        contract.setLastModifiedDate(LocalDateTime.now(DateTimeConstant.VIETNAM_ZONE_ID));

        var saved = contractRepository.save(contract);
        logActivity(saved, actorId, ContractActivityAction.SUBMIT, command.getMessage());
        return decorate(saved);
    }

    @Override
    @Transactional
    public AdminContractDTO approve(AdminContractApprovalCommandDTO command) {
        String actorId = requireActor(command.getApprovedBy(), "phê duyệt hợp đồng");
        var contract = fetchContract(command.getContractId());
        assertStatus(contract, "phê duyệt hợp đồng", ContractStatus.PENDING);
        if (!StringUtils.hasText(contract.getSignedPdfUrl())) {
            throw invalidState("Cần có file hợp đồng đã ký trước khi phê duyệt.");
        }
        contract.setPreviousStatus(contract.getContractStatus());
        contract.setContractStatus(ContractStatus.ACTIVE.toLegacyValue());
        contract.setApprovedAt(LocalDateTime.now(DateTimeConstant.VIETNAM_ZONE_ID));
        contract.setWorkflowLock(false);
        contract.setRejectedReason(null);
        contract.setLastModifiedBy(actorId);
        contract.setLastModifiedDate(LocalDateTime.now(DateTimeConstant.VIETNAM_ZONE_ID));

        var saved = contractRepository.save(contract);
        logActivity(saved, actorId, ContractActivityAction.APPROVE, command.getComment());
        return decorate(saved);
    }

    @Override
    @Transactional
    public AdminContractDTO reject(AdminContractRejectCommandDTO command) {
        String actorId = requireActor(command.getRejectedBy(), "từ chối hợp đồng");
        var contract = fetchContract(command.getContractId());
        assertStatus(contract, "từ chối hợp đồng", ContractStatus.PENDING);
        contract.setPreviousStatus(contract.getContractStatus());
        contract.setContractStatus(ContractStatus.REJECTED.toLegacyValue());
        contract.setRejectedReason(command.getReason());
        contract.setWorkflowLock(false);
        contract.setApprovedAt(null);
        contract.setLastModifiedBy(actorId);
        contract.setLastModifiedDate(LocalDateTime.now(DateTimeConstant.VIETNAM_ZONE_ID));

        var saved = contractRepository.save(contract);
        logActivity(saved, actorId, ContractActivityAction.REJECT, command.getReason());
        return decorate(saved);
    }

    @Override
    @Transactional
    public AdminContractDTO reopen(AdminContractReopenCommandDTO command) {
        String actorId = requireActor(command.getReopenedBy(), "mở lại hợp đồng");
        var contract = fetchContract(command.getContractId());
        assertStatus(contract, "mở lại hợp đồng", ContractStatus.REJECTED);
        contract.setPreviousStatus(contract.getContractStatus());
        contract.setContractStatus(ContractStatus.DRAFT.toLegacyValue());
        contract.setWorkflowLock(false);
        contract.setRejectedReason(null);
        contract.setSubmittedAt(null);
        contract.setApprovedAt(null);
        contract.setLastModifiedBy(actorId);
        contract.setLastModifiedDate(LocalDateTime.now(DateTimeConstant.VIETNAM_ZONE_ID));

        var saved = contractRepository.save(contract);
        logActivity(saved, actorId, ContractActivityAction.REOPEN, command.getNote());
        return decorate(saved);
    }

    @Override
    @Transactional
    public AdminContractDTO changeStatus(AdminContractStatusChangeCommandDTO command) {
        String actorId = requireActor(command.getActorId(), "cập nhật trạng thái");
        var contract = fetchContract(command.getContractId());
        ContractStatus target = command.getTargetStatus();
        ContractStatus current = ContractStatus.fromLegacy(contract.getContractStatus());

        if (target == current) {
            return mapper.toDetail(contract);
        }

        switch (target) {
            case SUSPENDED -> {
                assertStatus(contract, "tạm dừng hợp đồng", ContractStatus.ACTIVE);
                contract.setPreviousStatus(contract.getContractStatus());
                contract.setContractStatus(target.toLegacyValue());
                contract.setWorkflowLock(true);
                contract.setTerminationReason(command.getReason());
                logActivity(contract, actorId, ContractActivityAction.SUSPEND, command.getReason());
            }
            case ACTIVE -> {
                if (!(current == ContractStatus.SUSPENDED || current == ContractStatus.SIGNED)) {
                    throw invalidState("Chỉ có thể kích hoạt lại hợp đồng đang tạm dừng hoặc đã ký.");
                }
                contract.setPreviousStatus(contract.getContractStatus());
                contract.setContractStatus(target.toLegacyValue());
                contract.setWorkflowLock(false);
                logActivity(contract, actorId, ContractActivityAction.ACTIVATE, command.getReason());
            }
            case TERMINATED -> {
                if (!(current == ContractStatus.ACTIVE || current == ContractStatus.SUSPENDED || current == ContractStatus.PENDING)) {
                    throw invalidState("Không thể chấm dứt hợp đồng ở trạng thái " + current);
                }
                contract.setPreviousStatus(contract.getContractStatus());
                contract.setContractStatus(target.toLegacyValue());
                contract.setTerminationReason(command.getReason());
                contract.setWorkflowLock(true);
                logActivity(contract, actorId, ContractActivityAction.TERMINATE, command.getReason());
            }
            default -> throw invalidState("Trạng thái đích không được hỗ trợ: " + target);
        }

        contract.setLastModifiedBy(actorId);
        contract.setLastModifiedDate(LocalDateTime.now(DateTimeConstant.VIETNAM_ZONE_ID));
        var saved = contractRepository.save(contract);
        return decorate(saved);
    }

    private Contract fetchContract(String contractId) {
        return contractRepository.findById(contractId)
                .orElseThrow(() -> new BusinessException(HttpStatus.NOT_FOUND.value(),
                        "Không tìm thấy hợp đồng: " + contractId,
                        HttpStatus.NOT_FOUND));
    }

    private ContractVersion fetchVersion(Contract contract, String versionId) {
        var version = contractVersionRepository.findById(versionId)
                .orElseThrow(() -> versionNotFound(versionId));
        if (!contract.getId().equals(version.getContractId())) {
            throw invalidState("Phiên bản này không thuộc hợp đồng: " + contract.getId());
        }
        return version;
    }

    private void logActivity(Contract contract, String actorId, ContractActivityAction action, String message) {
        activityLogRepository.save(com.vn.edufy.business.domain.ContractActivityLog.builder()
                .id(java.util.UUID.randomUUID().toString())
                .contractId(contract.getId())
                .actorId(actorId)
                .actorRole("ADMIN")
                .action(action)
                .message(message == null ? action.name() : message)
                .metadata(null)
                .createdAt(LocalDateTime.now(DateTimeConstant.VIETNAM_ZONE_ID))
                .build());
    }

    private String requireActor(String actorId, String action) {
        if (!StringUtils.hasText(actorId)) {
            throw new BusinessException(HttpStatus.UNAUTHORIZED.value(),
                    "Thiếu thông tin admin để " + action + ".",
                    HttpStatus.UNAUTHORIZED);
        }
        return actorId;
    }

    private void assertStatus(Contract contract, String action, ContractStatus... allowedStatuses) {
        ContractStatus current = ContractStatus.fromLegacy(contract.getContractStatus());
        boolean allowed = Arrays.stream(allowedStatuses).anyMatch(status -> status == current);
        if (!allowed) {
            throw invalidState("Không thể " + action + " khi hợp đồng đang ở trạng thái " + current);
        }
    }

    private BusinessException versionNotFound(String versionId) {
        return new BusinessException(HttpStatus.NOT_FOUND.value(),
                "Không tìm thấy phiên bản hợp đồng: " + versionId,
                HttpStatus.NOT_FOUND);
    }

    private BusinessException invalidState(String message) {
        return new BusinessException(HttpStatus.BAD_REQUEST.value(), message, HttpStatus.BAD_REQUEST);
    }

    private AdminContractDTO decorate(Contract contract) {
        boolean hasLockedVersion = contractVersionRepository.findLatestLockedVersion(contract.getId()).isPresent();
        boolean renewable = ContractViewHelper.isRenewable(contract, RENEWAL_WINDOW_DAYS);
        var dto = mapper.toDetail(contract);
        dto.setRenewable(renewable);
        dto.setExpiringSoon(ContractViewHelper.isExpiringSoon(contract, RENEWAL_WINDOW_DAYS));
        dto.setHasLockedVersion(hasLockedVersion);
        dto.setHasSignedPdf(ContractViewHelper.hasSignedPdf(contract));
        dto.setAllowedActions(ContractViewHelper.resolveAllowedActions(contract, hasLockedVersion, renewable));
        dto.setSignedPdfUrl(contract.getSignedPdfUrl());
        return dto;
    }
}
