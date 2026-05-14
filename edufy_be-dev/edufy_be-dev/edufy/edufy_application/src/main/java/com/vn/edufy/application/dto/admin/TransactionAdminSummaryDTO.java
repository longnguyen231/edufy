package com.vn.edufy.application.dto.admin;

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
public class TransactionAdminSummaryDTO {
    private String id;
    private String transactionCode;
    private String entityId;
    private String entityType;
    private BigDecimal amount;
    private String status;
    private LocalDateTime createdDate;
    private LocalDateTime expiresAt;
}
