package com.vn.edufy.application.dto.request.admin.contract;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.validation.constraints.NotBlank;

@JsonIgnoreProperties(ignoreUnknown = true)
public record ContractVersionCreateRequestDTO(
        String sourceVersionId,
        @NotBlank String contentHtml,
        String changeNote
) {
}
