package com.vn.edufy.application.dto.response.storage;

import lombok.Builder;
import lombok.Getter;
import lombok.Setter;

import java.time.Instant;
import java.util.Map;

@Getter
@Setter
@Builder
public class PresignUploadResponseDTO {
    private String uploadUrl;
    private String fileUrl;
    private String key;
    private Instant expiresAt;
    private Map<String, String> headers;
    private String method;
}
