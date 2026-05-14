package com.vn.edufy.common.enums.contract;

import java.util.Locale;

public enum ContractSignatureStatus {
    PENDING("pending"),
    SIGNED("signed"),
    DECLINED("declined");

    private final String dbValue;

    ContractSignatureStatus(String dbValue) {
        this.dbValue = dbValue;
    }

    public String getDbValue() {
        return dbValue;
    }

    public static ContractSignatureStatus fromDbValue(String value) {
        if (value == null) {
            return null;
        }
        String normalized = value.trim().toLowerCase(Locale.ROOT);
        for (ContractSignatureStatus status : values()) {
            if (status.dbValue.equals(normalized)) {
                return status;
            }
        }
        throw new IllegalArgumentException("Unsupported ContractSignatureStatus value: " + value);
    }
}
