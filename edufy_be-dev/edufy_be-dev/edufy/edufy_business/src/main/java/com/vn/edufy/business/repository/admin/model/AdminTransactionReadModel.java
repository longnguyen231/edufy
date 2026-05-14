package com.vn.edufy.business.repository.admin.model;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AdminTransactionReadModel {
    private String id;
    private String transactionCode;
    private String entityId;
    private String entityType;
    private BigDecimal amount;
    private String status;
    private LocalDateTime createdDate;
    private LocalDateTime expiresAt;
    private String note;
    private String payerName;
    private String payerEmail;
    private String payerPhone;
    private String beneficiaryName;
    private String beneficiaryAccount;
}
