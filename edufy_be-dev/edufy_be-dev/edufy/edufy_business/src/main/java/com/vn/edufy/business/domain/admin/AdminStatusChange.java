package com.vn.edufy.business.domain.admin;

import lombok.Builder;
import lombok.Getter;

import java.time.Instant;

/**
 * Represents a status transition triggered by an administrator.
 */
@Getter
@Builder
public class AdminStatusChange {
    private final String changedBy;
    private final String previousStatus;
    private final String newStatus;
    private final Instant changedAt;
    private final String reason;
}
