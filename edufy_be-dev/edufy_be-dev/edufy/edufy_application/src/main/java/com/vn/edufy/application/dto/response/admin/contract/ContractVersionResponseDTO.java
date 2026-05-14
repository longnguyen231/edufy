package com.vn.edufy.application.dto.response.admin.contract;

import java.time.OffsetDateTime;

public record ContractVersionResponseDTO(
        String id,
        Integer versionNo,
        String contentHtml,
        String contentPdfUrl,
        OffsetDateTime lockedAt,
        String lockedBy,
        boolean locked,
        OffsetDateTime createdAt
) {
}
