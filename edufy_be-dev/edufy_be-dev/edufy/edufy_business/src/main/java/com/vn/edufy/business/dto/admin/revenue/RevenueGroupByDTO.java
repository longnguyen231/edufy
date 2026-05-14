package com.vn.edufy.business.dto.admin.revenue;

public enum RevenueGroupByDTO {
    DAY,
    WEEK,
    MONTH,
    QUARTER,
    YEAR;

    public static RevenueGroupByDTO fromString(String value, RevenueGroupByDTO defaultValue) {
        if (value == null || value.isBlank()) {
            return defaultValue;
        }
        try {
            return RevenueGroupByDTO.valueOf(value.trim().toUpperCase());
        } catch (IllegalArgumentException ex) {
            return defaultValue;
        }
    }
}
