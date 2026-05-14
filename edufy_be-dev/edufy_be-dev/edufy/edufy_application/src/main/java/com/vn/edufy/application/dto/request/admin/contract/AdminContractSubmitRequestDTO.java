package com.vn.edufy.application.dto.request.admin.contract;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.validation.constraints.NotBlank;

@JsonIgnoreProperties(ignoreUnknown = true)
public record AdminContractSubmitRequestDTO(
        @NotBlank String versionId,
        String message
) {
}
