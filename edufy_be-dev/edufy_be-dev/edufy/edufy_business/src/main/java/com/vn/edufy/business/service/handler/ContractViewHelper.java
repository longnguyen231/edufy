package com.vn.edufy.business.service.handler;

import com.vn.edufy.business.domain.Contract;
import com.vn.edufy.common.enums.contract.ContractStatus;
import org.springframework.util.StringUtils;

import com.vn.edufy.common.constant.DateTimeConstant;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;

public final class ContractViewHelper {

    private ContractViewHelper() {
    }

    public static boolean isRenewable(Contract contract, int renewalWindowDays) {
        var status = ContractStatus.fromLegacy(contract.getContractStatus());
        if (status != ContractStatus.ACTIVE) {
            return false;
        }
        if (contract.getExpiresAt() == null) {
            return false;
        }
        long daysUntilExpire = ChronoUnit.DAYS.between(LocalDateTime.now(DateTimeConstant.VIETNAM_ZONE_ID), contract.getExpiresAt());
        return daysUntilExpire <= renewalWindowDays && contract.getExpiresAt().isAfter(LocalDateTime.now(DateTimeConstant.VIETNAM_ZONE_ID).minusDays(1));
    }

    public static boolean isRenewable(Contract contract) {
        var status = ContractStatus.fromLegacy(contract.getContractStatus());
        return status == ContractStatus.TERMINATED;
    }

    public static boolean isExpiringSoon(Contract contract, int renewalWindowDays) {
        if (contract.getExpiresAt() == null) {
            return false;
        }
        long daysUntilExpire = ChronoUnit.DAYS.between(LocalDateTime.now(DateTimeConstant.VIETNAM_ZONE_ID), contract.getExpiresAt());
        return daysUntilExpire <= renewalWindowDays && contract.getExpiresAt().isAfter(LocalDateTime.now(DateTimeConstant.VIETNAM_ZONE_ID).minusDays(1));
    }

    public static boolean hasSignedPdf(Contract contract) {
        return StringUtils.hasText(contract.getSignedPdfUrl());
    }

    public static List<String> resolveAllowedActions(Contract contract, boolean hasLockedVersion, boolean renewable) {
        var status = ContractStatus.fromLegacy(contract.getContractStatus());
        List<String> actions = new ArrayList<>();
        switch (status) {
            case DRAFT -> {
                actions.add("edit");
                actions.add("lockVersion");
                if (hasLockedVersion) {
                    actions.add("submit");
                }
            }
            case REJECTED -> {
                actions.add("edit");
                actions.add("lockVersion");
                actions.add("reopen");
                if (hasLockedVersion) {
                    actions.add("submit");
                }
            }
            case SUSPENDED -> {
                actions.add("edit");
                actions.add("lockVersion");
                actions.add("submit");
                actions.add("activate");
                actions.add("terminate");
            }
            case PENDING -> {
                actions.add("lockVersion");
                actions.add("approve");
                actions.add("reject");
            }
            case ACTIVE -> {
                actions.add("suspend");
                actions.add("terminate");
                if (renewable) {
                    actions.add("renew");
                }
            }
            case SIGNED -> {
                actions.add("activate");
                actions.add("terminate");
                if (renewable) {
                    actions.add("renew");
                }
            }
            case TERMINATED -> {
                // no-op
            }
        }
        return actions;
    }
}
