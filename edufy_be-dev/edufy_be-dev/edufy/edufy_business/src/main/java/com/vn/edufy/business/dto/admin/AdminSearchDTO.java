package com.vn.edufy.business.dto.admin;

import lombok.Builder;
import lombok.Getter;

import java.time.Instant;

@Getter
@Builder
public class AdminSearchDTO {
    private final String keyword;
    private final Instant createdFrom;
    private final Instant createdTo;
    private final Instant lastActiveFrom;
    private final Instant lastActiveTo;
    private final Boolean verified;
    private final Double minTotalSpent;
    private final Double maxTotalSpent;
    private final Long minCompletedSessions;
    private final Long maxCompletedSessions;

    public static AdminSearchDTO empty() {
        return AdminSearchDTO.builder().build();
    }
}
