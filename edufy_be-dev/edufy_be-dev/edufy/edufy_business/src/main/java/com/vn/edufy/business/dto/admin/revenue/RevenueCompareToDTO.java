package com.vn.edufy.business.dto.admin.revenue;

public enum RevenueCompareToDTO {
    PREVIOUS_PERIOD,
    PREVIOUS_YEAR;

    public static RevenueCompareToDTO fromString(String value, RevenueCompareToDTO defaultValue) {
        if (value == null || value.isBlank()) {
            return defaultValue;
        }
        try {
            return RevenueCompareToDTO.valueOf(value.trim().toUpperCase());
        } catch (IllegalArgumentException ex) {
            return defaultValue;
        }
    }
}
