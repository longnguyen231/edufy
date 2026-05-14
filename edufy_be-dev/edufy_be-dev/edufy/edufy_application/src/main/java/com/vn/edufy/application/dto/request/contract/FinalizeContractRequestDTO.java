package com.vn.edufy.application.dto.request.contract;

import jakarta.validation.constraints.NotBlank;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class FinalizeContractRequestDTO {

    @NotBlank
    private String contractId;
}
