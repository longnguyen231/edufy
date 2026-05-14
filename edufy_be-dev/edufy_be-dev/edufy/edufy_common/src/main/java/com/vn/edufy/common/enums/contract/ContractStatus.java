package com.vn.edufy.common.enums.contract;

import java.util.Locale;

public enum ContractStatus {
    DRAFT,
    PENDING,
    ACTIVE,
    REJECTED,
    SIGNED,
    TERMINATED,
    SUSPENDED;
    public static ContractStatus fromLegacy(String legacyStatus) {
        if (legacyStatus == null || legacyStatus.isBlank()) {
            return DRAFT;
        }
        return switch (legacyStatus.toLowerCase(Locale.ROOT)) {
            case "pending" -> PENDING;
            case "approved", "active" -> ACTIVE;
            case "rejected" -> REJECTED;
            case "signed" -> SIGNED;
            case "terminated" -> TERMINATED;
            case "suspended" -> SUSPENDED;
            default -> DRAFT;
        };
    }

    public String toLegacyValue() {
        return switch (this) {
            case DRAFT -> "draft";
            case PENDING -> "pending";
            case ACTIVE -> "active";
            case REJECTED -> "rejected";
            case SIGNED -> "signed";
            case TERMINATED -> "terminated";
            case SUSPENDED -> "suspended";
        };
    }
}
