package com.vn.edufy.business.dto.admin.revenue;

public enum RevenueRangeDTO {
    WEEK,
    MONTH,
    QUARTER,
    YEAR,
    CUSTOM;

    public static RevenueRangeDTO fromString(String value) {
        if (value == null || value.isBlank()) {
            return MONTH;
        }
        try {
            return RevenueRangeDTO.valueOf(value.trim().toUpperCase());
        } catch (IllegalArgumentException ex) {
            return MONTH;
        }
    }
}
