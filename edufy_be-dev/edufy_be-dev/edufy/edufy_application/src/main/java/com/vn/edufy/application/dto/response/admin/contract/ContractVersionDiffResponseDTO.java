package com.vn.edufy.application.dto.response.admin.contract;

public record ContractVersionDiffResponseDTO(
        String baseVersionId,
        String targetVersionId,
        String diffHtml,
        String summary
) {
}
