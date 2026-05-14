package com.vn.edufy.business.dto.support;

import com.vn.edufy.common.enums.support.EntityType;
import com.vn.edufy.common.enums.support.SupportStatus;
import lombok.Builder;
import lombok.Getter;

import java.time.Instant;
import java.util.Set;

@Getter
@Builder
public class SupportRequestSearchCriteria {
    private final String keyword;
    private final Set<EntityType> entityTypes;
    private final Set<SupportStatus> statuses;
    private final Instant createdFrom;
    private final Instant createdTo;
}
