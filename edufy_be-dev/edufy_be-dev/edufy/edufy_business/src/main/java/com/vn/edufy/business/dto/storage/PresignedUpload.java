package com.vn.edufy.business.dto.storage;

import lombok.Builder;
import lombok.Getter;

import java.time.Instant;
import java.util.Map;

@Getter
@Builder
public class PresignedUpload {
    private final String uploadUrl;
    private final String fileUrl;
    private final String key;
    private final Instant expiresAt;
    private final Map<String, String> headers;
    private final String method;
}
