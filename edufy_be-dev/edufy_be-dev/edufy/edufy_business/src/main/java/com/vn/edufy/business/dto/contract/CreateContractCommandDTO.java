package com.vn.edufy.business.dto.contract;

import lombok.Builder;
import lombok.Value;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Value
@Builder
public class CreateContractCommandDTO {
    String adminId;
    String tutorId;
    String contractTemplateId;
    String title;
    String contractType;
    String counterpartyId;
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
