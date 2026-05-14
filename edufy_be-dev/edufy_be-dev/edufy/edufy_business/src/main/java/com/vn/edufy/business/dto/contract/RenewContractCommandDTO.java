package com.vn.edufy.business.dto.contract;

import lombok.Builder;
import lombok.Value;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Value
@Builder
public class RenewContractCommandDTO {
    String adminId;
    String baseContractId;
    String titleOverride;
    String contractTypeOverride;
    String counterpartyOverride;
    String contractTemplateOverride;
    LocalDateTime startDate;
    LocalDateTime endDate;
    LocalDateTime effectiveDate;
    LocalDateTime expiresAt;
    BigDecimal contractRate;
    String paymentTerm;
    String paymentAccount;
    String adminNotes;
    String contentHtml;
}
