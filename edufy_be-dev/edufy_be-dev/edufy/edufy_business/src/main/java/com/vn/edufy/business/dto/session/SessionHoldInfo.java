package com.vn.edufy.business.dto.session;

import lombok.AllArgsConstructor;
import lombok.Getter;

import java.time.Instant;

@Getter
@AllArgsConstructor
public class SessionHoldInfo {
    private String sessionId;
    private String studentId;
    private Instant expiresAt;
    private String transactionId;
}
