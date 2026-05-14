package com.vn.edufy.application.dto.response.support;

import com.vn.edufy.common.enums.support.EntityType;
import com.vn.edufy.common.enums.support.SupportStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class SupportRequestResponse {
    private String id;
    private String fullName;
    private String phone;
    private String email;
    private String message;
    private SupportStatus status;
    private EntityType entityType;
    private boolean loggedIn;
    private Instant createdDate;
    private Instant lastModifiedDate;
}
