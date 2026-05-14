package com.vn.edufy.business.dto.adminaccount;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
@AllArgsConstructor
public class AdminAccountMetricsDTO {
    private final long total;
    private final long active;
    private final long inactive;
    private final long verified;
}
