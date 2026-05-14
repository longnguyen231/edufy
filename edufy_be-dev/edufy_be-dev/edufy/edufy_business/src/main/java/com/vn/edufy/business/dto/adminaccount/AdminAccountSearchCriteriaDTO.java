package com.vn.edufy.business.dto.adminaccount;

import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class AdminAccountSearchCriteriaDTO {
    private final String keyword;
    private final Boolean enabled;
    private final Boolean emailVerified;
    private final String role;
}
