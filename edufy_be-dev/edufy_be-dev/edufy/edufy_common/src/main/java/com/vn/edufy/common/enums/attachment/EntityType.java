package com.vn.edufy.common.enums.attachment;

import lombok.Getter;

@Getter
public enum EntityType {
    MESSAGE("Message"),
    TUTOR("Tutor"),
    TUTOR_APPLICATION("TutorApplication"),
    CONTRACT("Contract"),
    CONTRACT_SIGNATURE("ContractSignature"),
    REFUND("Refund"),
    CERTIFICATE("Certificate"),
    PAYROLL("Payroll"),
    SESSION("Session");
    private final String dbValue;

    EntityType(String dbValue) {
        this.dbValue = dbValue;
    }

    public static EntityType fromDbValue(String dbValue) {
        if (dbValue == null) {
            return null;
        }
        for (EntityType type : values()) {
            if (type.dbValue.equalsIgnoreCase(dbValue)) {
                return type;
            }
        }
        throw new IllegalArgumentException("Unsupported attachment entity type: " + dbValue);
    }
}
