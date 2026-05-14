package com.vn.edufy.application.dto.request.contract;

import jakarta.validation.constraints.NotBlank;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Getter
@Setter
@NoArgsConstructor
public class SignContractRequestDTO {

    @NotBlank
    private String contractId;

    @NotBlank
    private String signature;

    @NotBlank
    private String signerRole;

    private BigDecimal contractValue;
    private String paymentAccount;
    private LocalDateTime effectiveDate;
    private LocalDateTime endDate;
}
