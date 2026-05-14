package com.vn.edufy.business.domain.admin;

import lombok.Builder;
import lombok.Getter;

import java.time.Instant;
import java.util.Collections;
import java.util.Map;

/**
 * Captures profile updates applied by an administrator.
 */
@Getter
@Builder
public class AdminProfileUpdate {
    private final String updatedBy;
    private final Map<String, Object> changedFields;
    private final Instant updatedAt;
    private final String note;

    public Map<String, Object> getChangedFields() {
        return changedFields == null ? Collections.emptyMap() : Collections.unmodifiableMap(changedFields);
    }
}
